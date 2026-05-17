# Demo Accounts — PropPilot Take-Home

## Credenciais

| Email | Senha | Agência | Função |
|-------|-------|---------|--------|
| `user1@alpha.local` | `user1` | Alpha Imoveis | Corretor — acessa inbox de contatos da Alpha |
| `user2@bravo.local` | `user2` | Bravo Realty | Corretor — acessa inbox de contatos da Bravo |

---

## O que essas contas fazem?

### Contexto: Multi-tenant com isolamento

Imagine que o PropPilot é um **SaaS para imobiliárias**. Cada imobiliária é um "tenant" (inquilino) independente. Não queremos que um corretor de uma agência veja os contatos de outra.

### User1 (Alpha Imoveis)

- **Login**: `user1@alpha.local` / `user1`
- **Pode fazer**:
  - Acessar `/inbox` e ver **apenas** contatos que chegaram no formulário público de `alpha-imoveis`
  - Alterar status dos contatos (new → contacted → discarded)
  - Ver contatos em tempo real quando alguém preenche o formulário `/c/alpha-imoveis`
- **NÃO pode fazer**:
  - Ver contatos da Bravo Realty (bloqueado por RLS no banco)
  - Acessar o inbox da Bravo mesmo que tente mexer na URL

### User2 (Bravo Realty)

- **Login**: `user2@bravo.local` / `user2`
- **Pode fazer**:
  - Acessar `/inbox` e ver **apenas** contatos que chegaram no formulário público de `bravo-realty`
  - Alterar status dos contatos (new → contacted → discarded)
  - Ver contatos em tempo real quando alguém preenche o formulário `/c/bravo-realty`
- **NÃO pode fazer**:
  - Ver contatos da Alpha Imoveis (bloqueado por RLS no banco)
  - Acessar o inbox da Alpha mesmo que tente mexer na URL

---

## Por que funciona assim?

### No banco (SQL/RLS)

Quando User1 tenta fazer `SELECT * FROM contacts`:

```sql
-- O RLS automaticamente filtra:
SELECT * FROM contacts
WHERE agency_id = (
  SELECT agency_id
  FROM profiles
  WHERE user_id = 'UUID_DO_USER1'
)
```

**User1 vê apenas:** contatos da Alpha (agency_id = alpha's id)  
**User2 vê apenas:** contatos da Bravo (agency_id = bravo's id)

É a política `contacts_select_own_agency` fazendo a mágica. Mesmo que o app front-end tente burlá-la, o banco rejeita.

### No formulário público

Quando alguém acessa `/c/alpha-imoveis` e submete:

```
Nome: João Silva
Email: joao@email.com
Mensagem: Tenho interesse em um imóvel
```

Isso chama a função `create_contact_by_slug('alpha-imoveis', ...)` que:

1. Resolve `'alpha-imoveis'` → encontra o UUID correto da Alpha
2. Insere o contato com `agency_id = alpha's uuid`
3. Ninguém precisa logar; é puro SQL seguro

Depois, **User1 e User2 veem em tempo real** (via realtime Supabase) os novos contatos chegando — cada um no seu inbox, isolado.

---

## Resumo Visual

```
Público (sem login)
├─ /c/alpha-imoveis  → formulário → insere em contacts (agency=alpha)
└─ /c/bravo-realty   → formulário → insere em contacts (agency=bravo)

Autenticado (com login)
├─ User1 → /inbox → vê APENAS contatos da Alpha (RLS garante)
└─ User2 → /inbox → vê APENAS contatos da Bravo (RLS garante)
```

**Verificar isolamento**: Loga com User1, anota um contato. Loga com User2. Se vê diferentes, RLS tá certo!
