# Usa uma imagem leve do Node.js
FROM node:18-alpine

# Define o diretório de trabalho dentro do container
WORKDIR /app

# Copia os arquivos de dependência primeiro (para aproveitar o cache do Docker)
COPY package*.json ./

# Instala as dependências
RUN npm install

# Copia o restante do código do projeto
COPY . .

# Expõe a porta definida no seu .env (3006) e no index.js
EXPOSE 3006

# Comando para iniciar a aplicação, conforme definido no seu package.json
CMD ["npm", "start"]