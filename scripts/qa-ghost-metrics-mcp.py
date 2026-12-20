"""Optional integration check against the Python MCP SDK. Synthetic metrics only."""
import asyncio
from pathlib import Path

from mcp import ClientSession, StdioServerParameters
from mcp.client.stdio import stdio_client

ROOT = Path(__file__).resolve().parents[1]


async def read(host, cursor=None):
    folder = ROOT / 'Mods' / host / 'skills/ghost-connector-contract/scripts'
    server = StdioServerParameters(command='node', args=[
        str(folder/'read-metrics.mjs'), 'mcp', str(folder/'demo-map.json'), str(folder/'demo-rows.json')])
    async with stdio_client(server) as (reader, writer):
        async with ClientSession(reader, writer) as client:
            init = await client.initialize()
            assert init.protocolVersion == '2025-11-25'
            tools = (await client.list_tools()).tools
            assert len(tools) == 1 and tools[0].annotations.readOnlyHint
            invalid = await client.call_tool('list_metrics', {'cursor': 'wrong'})
            assert invalid.isError
            args = {'limit': 2}
            if cursor:
                args['cursor'] = cursor
            result = await client.call_tool('list_metrics', args)
            assert not result.isError
            return result.structuredContent


async def run():
    for first, second in [('GhostCodex', 'GhostPrompts'), ('GhostPrompts', 'GhostCodex')]:
        page = await read(first)
        assert page['nextCursor'] and len(page['items']) == 2
        remaining = await read(second, page['nextCursor'])
        assert remaining['revision'] == page['revision'] and remaining['nextCursor'] is None
        assert [item['value'] for item in page['items'] + remaining['items']] == [128, 246, 384]
        print(first, 'to', second, 'verified discovery, refusal and cursor continuation')


if __name__ == '__main__':
    asyncio.run(asyncio.wait_for(run(), 30))
