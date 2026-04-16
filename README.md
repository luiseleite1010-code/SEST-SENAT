# SEST SENAT — Portal de Cursos para o Transporte

Site estático com inscrição em cursos e integração de pagamento via **Medusa Pay (Pix)**.

---

## Estrutura do projeto

```
sest-senat/
├── index.html          ← Site completo (uma única página)
├── assets/
│   └── sest-senat-logo.png  ← Coloque o logo aqui
├── api/
│   └── pix.js          ← Worker do Cloudflare (proxy para a Medusa Pay)
└── README.md
```

---

## 1. Configurar o logo

Coloque o arquivo de logo com o nome exato `sest-senat-logo.png` dentro da pasta `assets/`.
Se não colocar, o site exibirá o texto "SEST SENAT" automaticamente como fallback.

---

## 2. Configurar a URL da API Medusa Pay

Abra o `index.html` e localize esta linha (próximo ao final, antes do `</script>`):

```js
var MEDUSA_API_URL = '/api/pix';
```

Em produção com Cloudflare Pages + Worker, mantenha `/api/pix`.
Para testes locais, substitua pela URL completa da sua API Medusa Pay.

---

## 3. Subir no GitHub

### Passo a passo

```bash
# 1. Crie um repositório no GitHub (ex: sest-senat-cursos)
#    Acesse: https://github.com/new

# 2. Clone ou inicialize localmente
git init
git add .
git commit -m "feat: portal de cursos SEST SENAT com Medusa Pay"

# 3. Conecte ao repositório remoto
git remote add origin https://github.com/SEU_USUARIO/sest-senat-cursos.git
git branch -M main
git push -u origin main
```

---

## 4. Deploy no Cloudflare Pages

### 4.1 Criar o projeto no Cloudflare Pages

1. Acesse [https://pages.cloudflare.com](https://pages.cloudflare.com)
2. Clique em **"Create a project"** → **"Connect to Git"**
3. Autorize o GitHub e selecione o repositório `sest-senat-cursos`
4. Configure o build:

| Campo | Valor |
|-------|-------|
| Framework preset | **None** |
| Build command | *(deixe vazio)* |
| Build output directory | `/` |
| Root directory | `/` |

5. Clique em **"Save and Deploy"**

Seu site estará disponível em: `https://sest-senat-cursos.pages.dev`

---

## 5. Configurar o Worker da API Pix (Cloudflare Workers)

O arquivo `api/pix.js` precisa ser deployado como um **Cloudflare Worker** para fazer proxy seguro das chamadas à Medusa Pay sem expor credenciais no frontend.

### 5.1 Instalar Wrangler (CLI do Cloudflare)

```bash
npm install -g wrangler
wrangler login
```

### 5.2 Criar o worker

```bash
cd api
wrangler deploy pix.js --name sest-senat-pix
```

### 5.3 Vincular o Worker ao Pages (rota `/api/pix`)

No painel do Cloudflare Pages:
1. Vá em **Settings → Functions**
2. Em **"Routes"**, adicione: `/api/pix` → Worker `sest-senat-pix`

Ou adicione no `wrangler.toml`:

```toml
name = "sest-senat-pix"
compatibility_date = "2024-01-01"

[[routes]]
pattern = "sest-senat-cursos.pages.dev/api/pix"
zone_name = "pages.dev"
```

---

## 6. Variáveis de ambiente (Secrets)

No painel do Cloudflare Workers → **Settings → Variables**, adicione:

| Nome | Valor |
|------|-------|
| `MEDUSA_API_KEY` | Sua chave de API da Medusa Pay |
| `MEDUSA_BASE_URL` | URL base da Medusa Pay (ex: `https://api.medusapay.com.br`) |
| `PORTAL_URL` | URL do portal de estudos (ex: `https://ead.sestsenat.org.br`) |

---

## 7. Domínio personalizado (opcional)

No Cloudflare Pages → **Custom domains**:
1. Clique em **"Set up a custom domain"**
2. Digite seu domínio (ex: `cursos.sestsenat.org.br`)
3. Siga as instruções para apontar o DNS

---

## Fluxo do pagamento

```
Usuário clica "Inscrever-se"
    ↓
Preenche dados (4 etapas)
    ↓
Frontend chama GET /api/pix?acao=gerar_pix&valor=XX&nome=...&email=...&cpf=...
    ↓
Worker (pix.js) faz proxy seguro para a Medusa Pay
    ↓
Medusa Pay retorna { sucesso: true, copia_cola: "00020126..." }
    ↓
Frontend exibe QR Code + código copia-e-cola
    ↓
Usuário paga → clica "Já paguei ✓"
    ↓
Tela de sucesso → botão "Acessar o portal de estudos"
```

---

## Resposta esperada da Medusa Pay

```json
// Sucesso
{
  "sucesso": true,
  "copia_cola": "00020126580014br.gov.bcb.pix..."
}

// Erro
{
  "sucesso": false,
  "erro": "Descrição do erro"
}
```

---

## Suporte

Para dúvidas sobre a integração Medusa Pay, consulte a documentação oficial da plataforma.
