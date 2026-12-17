# Simulação de fraldas

O servidor Node.js 22 serve a planilha e a API. Todos os usuários compartilham um cenário. Restaurar as oito abas afeta todos. Alterações antigas do localStorage ficam no navegador original e não são importadas.

## Railway

1. No mesmo projeto e ambiente do PostgreSQL Rates, crie um serviço web com os arquivos desta pasta. Para usar o GitHub, publique primeiro as alterações, incluindo a imagem PNG, na branch conectada.
2. Defina DATABASE_URL como ${{Rates.DATABASE_URL}} e APP_PASSWORD com uma senha forte exclusiva do simulador. Não reutilize a senha do banco.
3. Inicie o deploy. O railway.json executa npm run migrate antes de iniciar o servidor. A migração cria public.simulacao_fraldas se necessário e inicializa somente o cenário ausente. O servidor não cria tabelas. O endpoint /health verifica se o cenário existe.
4. Em Networking, gere um domínio público e use HTTPS. Entre como simulador com a senha de APP_PASSWORD.
5. Edite um valor e recarregue a página para conferir a persistência. Se duas sessões editarem a mesma versão, a segunda recebe um aviso. Anote os valores pendentes antes de recarregar.

Para executar localmente após o deploy, configure as variáveis no ambiente do processo com uma conexão acessível a partir da máquina. Execute npm ci e npm start e abra http://localhost:3000. Alterações atingem o banco configurado.
