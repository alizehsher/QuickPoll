
const clients = new Map();

const addClient = (poll_id, res) => {
    if (!clients.has(poll_id)) {
        clients.set(poll_id, new Set());
    }

    const pollClients = clients.get(poll_id);
    pollClients.add(res);

    // Keep SSE connection alive every 25 seconds
    const heartbeat = setInterval(() => {
        if (!res.destroyed && !res.writableEnded) {
            try {
                res.write(': heartbeat\n\n');
            } catch (error) {
                cleanup();
            }
        } else {
            cleanup();
        }
    }, 25000);

    const cleanup = () => {
        clearInterval(heartbeat);

        pollClients.delete(res);

        if (pollClients.size === 0) {
            clients.delete(poll_id);
        }
    };

    res.on('close', cleanup);
};

const sendUpdate = (poll_id, data) => {
    const pollClients = clients.get(poll_id);

    if (!pollClients) return;

    pollClients.forEach((res) => {
        if (!res.destroyed && !res.writableEnded) {
            try {
                res.write(`data: ${JSON.stringify(data)}\n\n`);
            } catch (error) {
                console.error('SSE update error:', error);
            }
        }
    });
};

module.exports = { addClient, sendUpdate };
