const express = require('express');
const router = express.Router();
const userController = require('../Controllers/userController')

// Rotas de Leitura (Read)
router.get('/', userController.getAllUsers);       // GET /users
router.get('/:id', userController.getUserById);    // GET /users/1

// Rotas de Criação (Create)
router.post('/register', userController.createUser); // POST /users/register

// Rotas de Atualização (Update)
router.put('/:id', userController.updateUser);     // PUT /users/1

// Rotas de Deleção (Delete)
router.delete('/:id', userController.deleteUser);  // DELETE /users/1

// Rota Especial (Login)
router.post('/login', userController.login);       // POST /users/login

module.exports = router;