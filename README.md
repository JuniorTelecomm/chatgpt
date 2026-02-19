# Gerador de script para autorização de ONU (Huawei MA5680T)

Aplicação web simples (HTML/CSS/JS) para montar scripts-base de provisionamento/autorização de ONU em OLT Huawei MA5680T.

## Novidades desta versão

- Geração em **lote** (vários seriais, um por linha).
- Saída separada por etapa operacional:
  1. `ont add`
  2. `ont port native-vlan`
  3. `service-port`
- Aba **IA** para importar planilha `.xlsx/.xls` e extrair automaticamente seriais detectados.

## Como usar

1. Abra `index.html` no navegador.
2. Na aba **Gerador em Lote**, preencha os parâmetros de rede e IDs iniciais.
3. Cole os seriais (1 por linha) ou use a **Aba IA** para extrair da planilha.
4. Clique em **Gerar scripts por etapa**.
5. Copie cada bloco por parte (ou use **Copiar tudo**).

## Fluxo técnico (MA5680T)

1. Entrar na interface GPON (`interface gpon 0/<slot>`).
2. Autorizar/adicionar ONU por SN:
   - `ont add <pon> <ont-id> sn-auth <SN> omci ont-lineprofile-id <line-profile> ont-srvprofile-id <srv-profile>`
3. Configurar VLAN na porta Ethernet da ONU:
   - `ont port native-vlan <pon> <ont-id> eth 1 vlan <vlan> priority 0`
4. Criar service-port:
   - `service-port <id> vlan <vlan> gpon 0/<slot>/<pon> ont <ont-id> gemport <gemport> multi-service user-vlan <vlan> tag-transform translate`

> ⚠️ Em produção, os comandos podem variar conforme versão de firmware, template operacional e política da operadora. Sempre valide em laboratório antes.
