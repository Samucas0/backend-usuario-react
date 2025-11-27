const db = require('../db');
const jwt = require('jsonwebtoken');

const userController = {
    
    // --- LISTAR TODOS ---
    getAllUsers: async (req, res) => {
        try {
            const [rows] = await db.query('SELECT usuario_id, usuario_nome, usuario_email, usuario_dataDeNascimento, usuario_telefone, usuario_endereco FROM usuario');
            res.json(rows);
        } catch (error) {
            res.status(500).json({ error: error.message });
        }
    },

    // --- BUSCAR USUÁRIO POR ID ---
    getUserById: async (req, res) => {
        const { id } = req.params;
        try {
            const [rows] = await db.query('SELECT usuario_id, usuario_nome, usuario_email, usuario_dataDeNascimento, usuario_telefone, usuario_endereco FROM usuario WHERE usuario_id = ?', [id]);
            
            if (rows.length === 0) {
                return res.status(404).json({ message: "Usuário não encontrado" });
            }
            
            res.json(rows[0]);
        } catch (error) {
            res.status(500).json({ error: error.message });
        }
    },

    // --- CRIAR USUÁRIO ---
    createUser: async (req, res) => {
        const { nome, email, senha, dataNascimento, telefone, endereco } = req.body;

        if (!nome || !email || !senha) {
            return res.status(400).json({ message: "Preencha todos os campos obrigatórios" });
        }

        try {
            const [existing] = await db.query('SELECT * FROM usuario WHERE usuario_email = ?', [email]);
            if (existing.length > 0) {
                return res.status(409).json({ message: "Email já cadastrado" });
            }

            const query = `
                INSERT INTO usuario (usuario_nome, usuario_email, usuario_senha, usuario_dataDeNascimento, usuario_telefone, usuario_endereco) 
                VALUES (?, ?, ?, ?, ?, ?)
            `;
            
            const [result] = await db.query(query, [nome, email, senha, dataNascimento, telefone, endereco]);

            res.status(201).json({ 
                message: "Usuário criado com sucesso",
                id: result.insertId 
            });
        } catch (error) {
            res.status(500).json({ error: error.message });
        }
    },

    // --- ATUALIZAR USUÁRIO ---
    updateUser: async (req, res) => {
        const { id } = req.params;
        const { nome, email, senha, dataNascimento, telefone, endereco } = req.body;

        try {
            const [current] = await db.query('SELECT * FROM usuario WHERE usuario_id = ?', [id]);
            
            if (current.length === 0) {
                return res.status(404).json({ message: "Usuário não encontrado" });
            }

            const user = current[0];

            // Mescla os dados novos com os antigos
            const novoNome = nome || user.usuario_nome;
            const novoEmail = email || user.usuario_email;
            const novaSenha = senha || user.usuario_senha;
            const novaData = dataNascimento || user.usuario_dataDeNascimento;
            const novoTelefone = telefone || user.usuario_telefone;
            const novoEndereco = endereco || user.usuario_endereco;

            const query = `
                UPDATE usuario 
                SET usuario_nome = ?, usuario_email = ?, usuario_senha = ?, usuario_dataDeNascimento = ?, usuario_telefone = ?, usuario_endereco = ?
                WHERE usuario_id = ?
            `;

            await db.query(query, [novoNome, novoEmail, novaSenha, novaData, novoTelefone, novoEndereco, id]);

            res.json({ 
                message: "Usuário atualizado com sucesso",
                user: {
                    id: id,
                    nome: novoNome,
                    email: novoEmail,
                    telefone: novoTelefone,
                    endereco: novoEndereco
                }
            });
        } catch (error) {
            console.error("Erro no update:", error);
            res.status(500).json({ error: error.message });
        }
    },

    // --- DELETAR USUÁRIO ---
    deleteUser: async (req, res) => {
        const { id } = req.params;

        try {
            const [result] = await db.query('DELETE FROM usuario WHERE usuario_id = ?', [id]);

            if (result.affectedRows === 0) {
                return res.status(404).json({ message: "Usuário não encontrado" });
            }

            res.json({ message: "Usuário deletado com sucesso" });
        } catch (error) {
            res.status(500).json({ error: error.message });
        }
    },

    // --- LOGIN ---
    login: async (req, res) => {
        const { email, senha } = req.body;

        try {
            const [rows] = await db.query('SELECT * FROM usuario WHERE usuario_email = ?', [email]);

            if (rows.length === 0) {
                return res.status(404).json({ message: "Usuário não encontrado" });
            }

            const user = rows[0];

            if (user.usuario_senha !== senha) {
                return res.status(401).json({ message: "Senha incorreta" });
            }

            const token = jwt.sign(
                { 
                    id: user.usuario_id, 
                    email: user.usuario_email,
                    role: 'usuario'
                },
                process.env.JWT_SECRET,
                { expiresIn: '1h' } 
            );

            res.json({
                message: "Login realizado com sucesso",
                token: token,
                user: {
                    id: user.usuario_id,
                    nome: user.usuario_nome,
                    email: user.usuario_email,
                    telefone: user.usuario_telefone,
                    endereco: user.usuario_endereco,
                    foto: user.usuario_foto ? `http://localhost:3006/uploads/${user.usuario_foto}` : null,
                    role: 'usuario'
                }
            });

        } catch (error) {
            res.status(500).json({ error: error.message });
        }
    }
};

module.exports = userController;