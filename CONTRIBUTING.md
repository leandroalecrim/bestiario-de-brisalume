# Fluxo de trabalho

O projeto usa Git Flow. Toda mudança entra por pull request.

| Branch | Sai de | Entra em | Para quê |
| --- | --- | --- | --- |
| `main` | | | Versão publicada. Só recebe `release/*` e `hotfix/*`. |
| `develop` | `main` | | Próxima versão. |
| `feature/nome-curto` | `develop` | `develop` | Uma novidade ou correção comum. |
| `release/x.y.z` | `develop` | `main` e `develop` | Ajustes finais de uma versão. |
| `hotfix/x.y.z` | `main` | `main` e `develop` | Correção urgente do que está publicado. |

- Use merge commit, não squash, nos pull requests de `release/*` e `hotfix/*`. O squash separa os históricos de `main` e `develop` e causa conflitos na versão seguinte.
- Em toda versão, mude o número em `package.json`, em `VERSION` no `sw.js` e nos dois `?v=` do `index.html`. Sem isso, quem já joga continua na versão antiga. Os testes conferem se os números são iguais.
- Marque cada versão na `main` com uma tag, como `v1.0.0`.
- Os testes (`npm test`) precisam passar antes do merge.
