// Só a navegação sem o parâmetro pode escolher a primeira criança automaticamente.
export function criancaSelecionada(lista, escolha) {
  if (escolha == null) return lista?.[0] ?? null;
  if (!/^\d+$/.test(escolha)) return null;
  const id = Number(escolha);
  if (!Number.isSafeInteger(id) || id <= 0) return null;
  return lista?.find(c => c.id === id) ?? null;
}
