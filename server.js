const express = require("express");
const session = require("express-session");
const FileStore = require("session-file-store")(session);
const fs = require("fs");
const path = require("path");
const app = express();
const PORT = 3000;

app.use(express.json());
app.use(express.static("public"));

app.use(
    session({
        store: new FileStore({
            logFn: function () {},
            path: "./sessions",
        }),
        secret: "um-segredo-muito-forte-para-sua-plataforma-pode-ser-qualquer-coisa",
        resave: false,
        saveUninitialized: false,
        cookie: {
            secure: false, // Mude de volta para FALSE. Esta é a chave da solução.
            httpOnly: true,
            sameSite: "lax", // Mude de volta para 'lax'. É mais compatível neste cenário.
            maxAge: 1000 * 60 * 60 * 24, // Cookie válido por 1 dia
        },
    }),
);

const dbPath = path.join(__dirname, "db.json");

const checkAuth = (req, res, next) => {
    if (req.session.user) {
        return next();
    }
    res.status(401).json({ message: "Acesso não autorizado." });
};

const checkAdmin = (req, res, next) => {
    if (req.session.user && req.session.user.role === "admin") {
        return next();
    }
    res.status(403).json({
        message: "Recurso disponível apenas para administradores.",
    });
};

app.post("/api/login", (req, res) => {
    const { username, password } = req.body;
    fs.readFile(dbPath, "utf8", (err, data) => {
        if (err) return res.status(500).send({ message: "Erro no servidor." });

        const db = JSON.parse(data);
        const user = db.usuarios.find(
            (u) => u.username === username && u.password === password,
        );

        if (user) {
            req.session.regenerate(function (err) {
                if (err)
                    return res
                        .status(500)
                        .send({ message: "Erro ao regenerar a sessão." });

                req.session.user = {
                    id: user.id,
                    username: user.username,
                    role: user.role,
                };

                req.session.save(function (err) {
                    if (err)
                        return res
                            .status(500)
                            .send({ message: "Erro ao salvar a sessão." });
                    res.status(200).json(req.session.user);
                });
            });
        } else {
            res.status(401).send({ message: "Usuário ou senha inválidos." });
        }
    });
});

app.get("/api/logout", (req, res) => {
    req.session.destroy((err) => {
        if (err) return res.status(500).send("Erro ao fazer logout.");
        res.clearCookie("connect.sid");
        res.status(200).send({ message: "Logout realizado com sucesso." });
    });
});

app.get("/api/session", (req, res) => {
    if (req.session.user) {
        res.json(req.session.user);
    } else {
        res.status(401).json({ message: "Nenhuma sessão ativa." });
    }
});

app.get("/api/treinamentos", checkAuth, (req, res) => {
    fs.readFile(dbPath, "utf8", (err, data) => {
        if (err) return res.status(500).send("Erro ao ler o banco de dados.");
        res.json(JSON.parse(data));
    });
});

app.get("/api/categorias", checkAuth, (req, res) => {
    fs.readFile(dbPath, "utf8", (err, data) => {
        if (err) return res.status(500).send("Erro ao ler.");
        const db = JSON.parse(data);
        const todasAsCategorias = db.treinamentos.map((t) => t.categoria);
        const categoriasUnicas = [...new Set(todasAsCategorias)];
        res.json(categoriasUnicas);
    });
});

app.post("/api/treinamentos", checkAuth, checkAdmin, (req, res) => {
    const novoTreinamento = req.body;
    fs.readFile(dbPath, "utf8", (err, data) => {
        if (err) return res.status(500).send("Erro ao ler.");
        const db = JSON.parse(data);
        novoTreinamento.id = Date.now();
        db.treinamentos.push(novoTreinamento);
        fs.writeFile(dbPath, JSON.stringify(db, null, 2), (err) => {
            if (err) return res.status(500).send("Erro ao salvar.");
            res.status(201).json(novoTreinamento);
        });
    });
});

app.put("/api/treinamentos/:id", checkAuth, checkAdmin, (req, res) => {
    const idParaEditar = parseInt(req.params.id);
    const dadosAtualizados = req.body;
    fs.readFile(dbPath, "utf8", (err, data) => {
        if (err) return res.status(500).send("Erro ao ler.");
        let db = JSON.parse(data);
        const index = db.treinamentos.findIndex((t) => t.id === idParaEditar);
        if (index === -1) return res.status(404).send("Não encontrado.");
        db.treinamentos[index] = { ...dadosAtualizados, id: idParaEditar };
        fs.writeFile(dbPath, JSON.stringify(db, null, 2), (err) => {
            if (err) return res.status(500).send("Erro ao salvar.");
            res.status(200).json(db.treinamentos[index]);
        });
    });
});

app.delete("/api/treinamentos/:id", checkAuth, checkAdmin, (req, res) => {
    const idParaDeletar = parseInt(req.params.id);
    fs.readFile(dbPath, "utf8", (err, data) => {
        if (err) return res.status(500).send("Erro ao ler.");
        let db = JSON.parse(data);
        db.treinamentos = db.treinamentos.filter((t) => t.id !== idParaDeletar);
        fs.writeFile(dbPath, JSON.stringify(db, null, 2), (err) => {
            if (err) return res.status(500).send("Erro ao salvar.");
            res.status(200).send({ message: "Deletado." });
        });
    });
});

app.listen(3000, () => {
    console.log(`Servidor iniciado. Sua plataforma está pronta!`);
});
