const clients = new Map();

const addClient = (poll_id, res) => {
    if (!clients.has(poll_id)) {
        clients.set(poll_id, new Set());
    }

    clients.get(poll_id).add(res);

    res.on('close', () => {
        clients.get(poll_id)?.delete(res);

        if (clients.get(poll_id)?.size === 0) {
            clients.delete(poll_id);
        }
    });
};

const sendUpdate = (poll_id, data) => {
    const pollClients = clients.get(poll_id);

    if (!pollClients) return;

    pollClients.forEach((res) => {
        res.write(`data: ${JSON.stringify(data)}\n\n`);
    });
};

module.exports = { addClient, sendUpdate };
