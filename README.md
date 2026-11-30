# Gestão e Rotas

Sistema moderno de rastreamento logístico em tempo real, gestão de estoque e controle de entregas com frontend em **React 19 + Vite**, design system moderno com **Modo Claro / Modo Escuro**, e backend robusto em **Node.js, Express, Prisma ORM, JWT e Criptografia AES-256-GCM + Bcrypt**.

---

## 🚀 Como Iniciar o Projeto

### 1. Instalação das Dependências
```bash
npm install
```

### 2. Configurar o Banco de Dados (Prisma ORM)
O projeto está configurado por padrão com **SQLite local** (`file:./dev.db`), não necessitando de nenhuma instalação externa para rodar de imediato:
```bash
# Sincroniza o schema com o banco de dados
npm run prisma:push

# Popula o banco com dados e usuários de teste
npm run prisma:seed
```

*(Opcional)* Para utilizar **PostgreSQL**, basta subir o container Docker e configurar a variável `DATABASE_URL` no `.env`:
```bash
docker compose up -d
```

### 3. Executar Frontend + Backend Juntos
```bash
npm run dev:all
```
Ou individualmente em terminais separados:
- **Backend API**: `npm run server` (disponível em `http://localhost:3001/api`)
- **Frontend Vite**: `npm run dev` (disponível em `http://localhost:5173`)

### 4. Executar os Testes Automatizados da API
```bash
npm test
```

---

## 🔑 Credenciais Iniciais de Teste

| Perfil | Identificador / E-mail | Senha / Código |
| :--- | :--- | :--- |
| **Distribuidora / Admin** | CNPJ: `12.345.678/0001-90`<br>E-mail: `contato@translog.com.br` | `123456` |
| **Cliente** | E-mail: `maria@email.com`<br>ID: `CLI-7K2M` | `123456` (ou `CLI-7K2M`) |
| **Entregador** | Código de Acesso Exclusivo | `ENT-8H2K` |

---

## 🏗 Arquitetura do Backend (`/server`)

- **`prisma/schema.prisma`**: Modelos relacionais (`Empresa`, `Cliente`, `Entregador`, `Produto`, `Pedido`, `HistoricoEntrega`, `Mensagem`).
- **`server/controllers/`**:
  - `authController.js`: Autenticação de empresas, clientes e entregadores, emissão de JWT e validações.
  - `clientController.js`: Cadastro de clientes com geração do ID `CLI-XXXX` e criptografia simétrica AES-256-GCM.
  - `driverController.js`: Cadastro de entregadores com código `ENT-XXXX` e alternância de status ativo/inativo.
  - `orderController.js`: Criação de pedidos e atualização de status/localização com auditoria em `HistoricoEntrega`.
  - `stockController.js`: Gestão de produtos, controle de estoque mínimo e reposição.
  - `chatController.js`: Mensageria em tempo real entre cliente, empresa e motorista.
- **`server/middlewares/`**:
  - `auth.js`: Validação de tokens JWT (`autenticarJWT`) e controle de acesso baseado em roles (`autorizarPerfil`).
- **`server/utils/`**:
  - `crypto.js`: Hashing com `bcryptjs` e criptografia simétrica `AES-256-GCM` com `node:crypto`.
  - `cnpj.js`: Validação matemática dos dígitos verificadores e consulta à BrasilAPI com fallback offline.
  - `codeGenerator.js`: Geração de códigos únicos com entropia controlada (`CLI-XXXX`, `ENT-XXXX`, `P-XXXX`).

---

## 🎨 Frontend React & UI/UX

- **Design System com Tokens CSS**: Suporte nativo e fluido a Modo Claro (`#F8FAFC`) e Modo Escuro (`#0F172A`), com alternador de tema acessível persistido em `localStorage`.
- **Rastreamento com Mapa Leaflet**: Stepper horizontal interativo conectado com barra animada e mapa interativo de localização da carga.
- **Chat em Tempo Real**: Mensageria integrada com estilo de bolhas, suporte a envio via Enter e avatares personalizados.
- **Proteção Visual & Responsividade**: Suporte completo a telas móveis, tablets e desktops sem distorções visuais.
