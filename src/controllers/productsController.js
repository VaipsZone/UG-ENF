const controller = {};

controller.list = (req, res) => {
    req.getConnection((err, conn) => {
        conn.query('CALL SHOW_PRODUCTS()', (queryErr, products) => {
        if (err) {
            console.error('Connection error:', err);
            return res.status(500).json({ error: 'DB connection error' });
        }
        console.log(products);
        res.render('inventario', { products : products[0] });
        });
    });
};
controller.create = (req, res) => {
    const data = [
        req.body.Nombre,
        req.body.Clasificacion,
        req.body.Presentacion,
        req.body.Sustancia,
        Number(req.body.Cantidad),
        Number(req.body.noPastillas),
        req.body.Sede,
        req.body.fechaCaducidad

    ];

    req.getConnection((err, conn) => {
        if(err) {
            console.error('Connection error:', err);
            return res.status(500).json({ error: 'DB connection error' });
        }
        console.log(data);
        conn.query('CALL INS_PRODUCT( ?, ?, ?, ?, ?, ?, ?, ? )', data, (err, result) => {
            if (err) {
                console.error('Query error:', err);
                return res.status(500).json({ error: 'DB query error' });
            }
            res.redirect('/inventario');
        });

    })
}
controller.delete = (req, res) => {
    const { id } = req.params;
    req.getConnection((err, conn) => {
        if(err) {
            console.error('Connection error:', err);
            return res.status(500).json({ error: 'DB connection error' });
        }
        conn.query('CALL DEL_PRODUCT(?)', [id], (err, result) => {
            if (err) {
                console.error('Query error:', err);
                return res.status(500).json({ error: 'DB query error' });
            }
            res.redirect('/inventario');
        });
    })
};
controller.edit = (req, res) => {
    const { id } = req.params;
    req.getConnection((err, conn) => {
        if(err) {
            console.error('Connection error:', err);
            return res.status(500).json({ error: 'DB connection error' });
        }
        conn.query('CALL GET_PRODUCT(?)', id, (err, products) => {
            if (err) {
                console.error('Query error:', err);
                res.redirect('/inventario');
                return res.status(500).json({ error: 'DB query error' });
            }
            console.log("GET-> PRODUCTO ",products[0]);
            res.render('editar', {title: 'Editar medicamento' ,product : products[0][0] });
        });
    })
};

controller.update = (req, res) => {
    const { id } = req.params;
    const data = [
        req.body.ID,
        req.body.Nombre,
        req.body.Clasificacion,
        req.body.Presentacion,
        req.body.Sustancia,
        Number(req.body.Cantidad),
        Number(req.body.noPastillas),
        req.body.Sede,
        req.body.fechaCaducidad
    ];
    req.getConnection((err, conn) => {
        if(err) {
            console.error('Connection error:', err);
            return res.status(500).json({ error: 'DB connection error' });
        }
        conn.query('CALL EDIT_PRODUCT( ?, ?, ?, ?, ?, ?, ?, ?, ? )', data, (err, result) => {
            if (err) {
                console.error('Query error:', err);
                return res.status(500).json({ error: 'DB query error' });
            }
            res.redirect('/inventario');
        });
    })
};

export default controller;