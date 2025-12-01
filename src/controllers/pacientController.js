const controller = {};

controller.getPacients = (req, res) => {
    req.getConnection((err, conn) => {
        if (err) {
            console.error('Connection error:', err);
            return res.status(500).json({ error: 'DB connection error' });
        }
        conn.query('CALL SHOW_PACIENTS()', (err, patients) => {
            if (err) {
                console.error('Query error:', err);
                return res.status(500).json({ error: 'DB query error' });
            }
            res.json(patients[0]);
        });
    });
};

export default controller;