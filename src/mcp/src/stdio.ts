import { McpFeatureRegistry } from './registry';
import { WaystoneMcpServer } from './server';
import { createWaystoneGeoMcpPlugin } from './geo-plugin';

const registry = new McpFeatureRegistry();
registry.register(createWaystoneGeoMcpPlugin({}));

const server = new WaystoneMcpServer(registry);
server.serveStdio(process.stdin, process.stdout);
