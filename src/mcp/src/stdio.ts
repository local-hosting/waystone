import { createWaystoneMcpRegistry } from './bootstrap';
import { WaystoneMcpServer } from './server';

const server = new WaystoneMcpServer(createWaystoneMcpRegistry());
server.serveStdio(process.stdin, process.stdout);
