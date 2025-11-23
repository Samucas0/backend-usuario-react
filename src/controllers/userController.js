const db = require('../db');
const jwt = require('jsonwebtoken');

const userController = {
    
    // --- LISTAR TODOS ---
    getAllUsers: async (req, res) => {
        try {
            // Selecionamos apenas dados seguros (sem a senha)
            const [rows] = await db.query('SELECT usuario_id, usuario_nome, usuario_email, usuario_dataDeNascimento FROM usuario');
            res.json(rows);
        } catch (error) {
            res.status(500).json({ error: error.message });
        }
    },

    // --- BUSCAR USUÁRIO POR ID ---
    getUserById: async (req, res) => {
        const { id } = req.params;
        try {
            const [rows] = await db.query('SELECT usuario_id, usuario_nome, usuario_email, usuario_dataDeNascimento FROM usuario WHERE usuario_id = ?', [id]);
            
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
        const { nome, email, senha, dataNascimento } = req.body;

        if (!nome || !email || !senha) {
            return res.status(400).json({ message: "Preencha todos os campos obrigatórios" });
        }

        try {
            const [existing] = await db.query('SELECT * FROM usuario WHERE usuario_email = ?', [email]);
            if (existing.length > 0) {
                return res.status(409).json({ message: "Email já cadastrado" });
            }

            const query = `
                INSERT INTO usuario (usuario_nome, usuario_email, usuario_senha, usuario_dataDeNascimento) 
                VALUES (?, ?, ?, ?)
            `;
            
            const [result] = await db.query(query, [nome, email, senha, dataNascimento]);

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
        // Recebe apenas o que o front mandar (pode ser só email, por exemplo)
        const { nome, email, senha, dataNascimento } = req.body;

        try {
            // Busca o usuário atual para não perder dados que não foram enviados
            const [current] = await db.query('SELECT * FROM usuario WHERE usuario_id = ?', [id]);
            
            if (current.length === 0) {
                return res.status(404).json({ message: "Usuário não encontrado" });
            }

            const user = current[0];

            // Mescla os dados novos com os antigos (se não mandou novo, mantém o antigo)
            const novoNome = nome || user.usuario_nome;
            const novoEmail = email || user.usuario_email;
            const novaSenha = senha || user.usuario_senha;
            const novaData = dataNascimento || user.usuario_dataDeNascimento;

            // Atualiza no banco
            const query = `
                UPDATE usuario 
                SET usuario_nome = ?, usuario_email = ?, usuario_senha = ?, usuario_dataDeNascimento = ?
                WHERE usuario_id = ?
            `;

            await db.query(query, [novoNome, novoEmail, novaSenha, novaData, id]);

            res.json({ 
                message: "Usuário atualizado com sucesso",
                user: {
                    id: id,
                    nome: novoNome,
                    email: novoEmail
                    // Retornamos os dados novos para o front atualizar o contexto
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
            // Erro comum: Foreign Key constraint (se o usuário tiver empréstimos vinculados, o banco pode impedir)
            res.status(500).json({ error: error.message });
        }
    },

    // --- LOGIN ---
    login: async (req, res) => {
        const { email, senha, login } = req.body; // Aceita email ou login (para bibliotecário)

        try {
            let query = 'SELECT * FROM usuario WHERE usuario_email = ?';
            let params = [email];
            
            const [rows] = await db.query(query, params);

            if (rows.length === 0) {
                return res.status(404).json({ message: "Usuário não encontrado" });
            }

            const user = rows[0];

            // Comparação de senha (O ideal era usar bcrypt)
            if (user.usuario_senha !==senha) {
                return res.status(401).json({ message: "Senha incorreta" });
            }

            // --- JWT ---
            const token = jwt.sign(
                { 
                    id: user.usuario_id, 
                    email: user.usuario_email,
                    role: 'usuario' // ou logica para definir admin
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