# ADT · Criador de sites

Plataforma para criar um site sem programar: a pessoa cria uma conta, escolhe um modelo, edita textos, cores e contatos num editor visual e publica com um link próprio.

**[▶ Ver a demonstração](https://dgduarte7.github.io/adt-criador-de-sites/)**

> A demonstração no GitHub Pages mostra o site, os modelos e o editor. Login, cadastro e publicação
> precisam de PHP + MySQL; para testar tudo, rode no XAMPP (instruções abaixo).

## Funcionalidades
- **Página inicial** com cena 3D interativa (inclina com o mouse) e celular 3D que gira com a rolagem.
- **Cadastro e login** com senha criptografada (`password_hash`), sessão segura e mensagens de erro claras.
- **6 modelos de site**: Portfólio Neon, Landing Pulse, Loja Aurora, Restaurante Brasa, Blog Papel e Startup Orbit.
- **Editor visual** com prévia ao vivo; o rascunho fica salvo no navegador.
- **Publicação**: cada site ganha um endereço próprio (`site.php?s=meu-site`); rascunhos só aparecem para o dono.

## Segurança
- Consultas com *prepared statements* (protege contra SQL injection).
- Senhas só como hash (bcrypt) e atualização automática do hash (`password_needs_rehash`).
- `session_regenerate_id` no login, cookie de sessão `HttpOnly` e `SameSite=Lax`.
- Mesma mensagem para usuário inexistente e senha errada (não revela quais contas existem).
- Erros do banco vão para o log do servidor, nunca para a tela.

## Estrutura
```
index.html            página inicial
login.html / .php     tela e processamento do login
register.html / .php  tela e processamento do cadastro
logout.php            encerra a sessão
session.php           devolve o usuário logado (JSON)
layouts.html          escolha do modelo
editor.html           editor visual
site.php              página pública de um site criado
api/sites.php         API REST dos sites (listar, salvar, publicar, excluir)
db.php                conexão com o banco e funções comuns
schema.sql            criação do banco e das tabelas
js/templates.js       os 6 modelos (geram o HTML do site)
js/editor.js          lógica do editor
js/scene.js           cena 3D do fundo (Three.js)
js/main.js            interações da página e dos formulários
```

## Como rodar
1. Instale o [XAMPP](https://www.apachefriends.org/) e copie esta pasta para `htdocs`.
2. Inicie **Apache** e **MySQL** no painel do XAMPP.
3. No phpMyAdmin (aba SQL), rode o arquivo `schema.sql`.
4. Acesse `http://localhost/<pasta>/` e crie uma conta.

A conexão usa o padrão do XAMPP (usuário `root`, sem senha). Em outro servidor, ajuste as constantes em `db.php`.

## Tecnologias
PHP 8 · MySQL/MariaDB · JavaScript (módulos ES) · Three.js · HTML5 · CSS3

---
Feito por **Douglas Duarte** · [Outros projetos](https://github.com/Dgduarte7)
