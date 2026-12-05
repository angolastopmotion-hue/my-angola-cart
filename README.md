# VendaZap Brasil

Plataforma para organizar vendas pelo WhatsApp: catálogo, estoque, pedidos e clientes em um só lugar. Cada vendedor pode compartilhar uma loja pública com o endereço `/loja/nome-da-loja`, e o cliente envia o pedido diretamente para o WhatsApp da loja.

**Aplicativo publicado:** [vendazap-br.lovable.app](https://vendazap-br.lovable.app)

## O que a plataforma oferece

- Cadastro de produtos com fotos, preços em reais, estoque, promoções e descrição completa.
- Loja pública com modelos visuais personalizáveis e link próprio para compartilhar.
- Pedidos, clientes e histórico organizados no painel do vendedor.
- Envio de pedidos pelo WhatsApp, além de links externos de produto e checkout.
- Recursos de loja física, como localização e horário, conforme o plano.
- Recursos e limites aplicados conforme o plano contratado.

## Pagamento dos planos

[Plano Semanal — R$ 10,90](https://pay.hotmart.com/Q108701741P?off=p4z9fh00)  
[Plano Mensal — R$ 50,90](https://pay.hotmart.com/Q108701741P?off=h9bqvh20)  
[Plano Anual — R$ 400,00](https://pay.hotmart.com/Q108701741P?off=5nqt67e8)

Cada link abre a oferta correspondente na Hotmart. A confirmação automática do pagamento e a ativação do plano ainda dependem da integração posterior com a Hotmart.

## Desenvolvimento local

O projeto usa TanStack Start, React, Vite, Nitro e Bun. A versão atual do Nitro requer Node.js 22.22.0 ou superior para publicação.

```bash
git clone <URL-DO-SEU-REPOSITORIO>
cd <PASTA-DO-PROJETO>
bun install --frozen-lockfile
bun run dev
```

Para conferir a compilação de produção localmente:

```bash
bun run build
bun run preview
```

## GitHub

1. Conecte o projeto a um repositório pela área **Project settings → Git** do Lovable.
2. Clone o endereço do repositório conectado, usando o comando acima.
3. Envie alterações para a branch sincronizada; alterações nessa branch também aparecem no Lovable.

Use a URL real do seu repositório no lugar de `<URL-DO-SEU-REPOSITORIO>`. Nunca envie arquivos `.env`, chaves privadas ou senhas para o GitHub.

## Publicação em Vercel, Netlify ou outro host

Este é um aplicativo com páginas renderizadas no servidor e funções de servidor; não publique como um site estático simples. O projeto usa Nitro e, por padrão, a configuração atual parte do destino Cloudflare. Para Vercel ou Netlify, selecione o destino Nitro correspondente nas variáveis de compilação do host:

| Hospedagem | Variável de compilação | Comando de compilação |
| --- | --- | --- |
| Vercel | `NITRO_PRESET=vercel` | `bun run build` |
| Netlify | Configurada em `netlify.toml` | `bun run build` |

No Netlify, use `dist` como diretório de publicação — não `dist/client`. A configuração em `netlify.toml` seleciona o destino Nitro e preserva as funções de servidor; não configure o app como exportação estática. No Vercel, mantenha a integração de servidor do Nitro, sem forçar uma exportação estática.

Documentação dos destinos: [TanStack Start na Vercel](https://vercel.com/docs/frameworks/full-stack/tanstack-start) · [Nitro no Netlify](https://nitro.build/deploy/providers/netlify).

### Configurações e dados

- Configure no host as mesmas variáveis públicas de conexão que o projeto já utiliza: `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY` e `VITE_SUPABASE_PROJECT_ID`.
- Configure as variáveis privadas exigidas pelo servidor somente no cofre de segredos do host. Não as coloque neste README, no código ou em arquivos enviados ao GitHub.
- A publicação do código não transfere o banco de dados, as contas, as imagens ou as configurações do Lovable Cloud. Este projeto continua dependendo do backend já conectado; mudar de hospedagem não migra esses dados.
- Para autenticação em um domínio próprio, adicione o novo domínio à lista de endereços autorizados de retorno do serviço de autenticação.

## Domínio próprio e links das lojas

Conecte o domínio nas configurações de domínio da hospedagem e aplique os registros DNS indicados por ela. Depois que o HTTPS estiver ativo, abra o painel do vendedor e copie novamente o link da loja.

O link compartilhado usa automaticamente o domínio atual e o formato `/loja/<slug>` — por exemplo, `https://seu-dominio.com/loja/minha-loja`. A hospedagem deve encaminhar essa rota ao aplicativo TanStack Start/Nitro para que o link também funcione quando aberto diretamente ou atualizado. Links antigos enviados com o domínio anterior continuam apontando para ele.

## Tecnologias

- React 19 e TanStack Start/Router
- Vite e Nitro
- TypeScript e Tailwind CSS
- Lovable Cloud para autenticação, dados e arquivos
- Bun para instalação de dependências
