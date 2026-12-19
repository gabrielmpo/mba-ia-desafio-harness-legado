import { describe, expect, it } from 'vitest'
import { classifyTicket, suggestReply } from './ai-client'

describe('classifyTicket', () => {
  it('classifica cobrança como billing', async () => {
    const result = await classifyTicket({ title: 'Cobrança em dobro', description: 'Veio duas vezes na fatura deste mês' })
    expect(result.category).toBe('billing')
  })

  it('classifica problema de senha como account', async () => {
    const result = await classifyTicket({ title: 'Esqueci a senha', description: 'Não recebo o e-mail de recuperação' })
    expect(result.category).toBe('account')
  })

  it('classifica erro como technical', async () => {
    const result = await classifyTicket({ title: 'Tela travou', description: 'O app travou ao abrir o relatório' })
    expect(result.category).toBe('technical')
  })

  it('usa other quando nada bate', async () => {
    expect(await classifyTicket({ title: 'Elogio', description: 'Gostei muito do atendimento de ontem' })).toEqual({
      category: 'other',
      priority: 'medium',
    })
  })

  it('respeita a ordem das regras de categoria', async () => {
    const result = await classifyTicket({ title: 'Erro no boleto', description: 'O boleto veio com erro no valor' })
    expect(result.category).toBe('billing')
  })

  it('ignora acentos e maiúsculas', async () => {
    const result = await classifyTicket({ title: 'NÃO FUNCIONA', description: 'Está tudo PARADO desde cedo' })
    expect(result).toEqual({ category: 'technical', priority: 'urgent' })
  })

  it('marca urgente', async () => {
    expect((await classifyTicket({ title: 'Site fora do ar', description: 'Ninguém consegue entrar no site' })).priority).toBe(
      'urgent',
    )
  })

  it('marca alta para nao consigo e bloqueado', async () => {
    expect((await classifyTicket({ title: 'Não consigo pagar', description: 'O botão de pagar some da tela' })).priority).toBe(
      'high',
    )
    expect(await classifyTicket({ title: 'Conta bloqueada', description: 'Minha conta foi bloqueada ontem' })).toEqual({
      category: 'account',
      priority: 'high',
    })
  })

  it('marca baixa para dúvida e sugestão', async () => {
    expect((await classifyTicket({ title: 'Dúvida', description: 'Como exporto os dados para planilha?' })).priority).toBe('low')
    expect((await classifyTicket({ title: 'Sugestão', description: 'Poderiam ter um modo escuro na tela' })).priority).toBe(
      'low',
    )
  })

  it('lança erro com [falha-ia] no título', async () => {
    await expect(classifyTicket({ title: 'Teste [falha-ia]', description: 'qualquer descrição aqui' })).rejects.toThrow()
  })

  it('usa o fake por padrão', async () => {
    const result = await classifyTicket({ title: 'Reembolso', description: 'Quero o reembolso da compra' })
    expect(result.category).toBe('billing')
  })
})

describe('suggestReply', () => {
  it('monta a resposta padrão', async () => {
    expect(await suggestReply({ customerName: 'Maria', title: 'Erro no login', description: 'Não entro' })).toBe(
      'Olá, Maria! Recebemos o seu chamado "Erro no login" e a nossa equipe já está analisando.',
    )
  })
})
