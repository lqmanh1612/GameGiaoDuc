// Early authoring guidance only; publication is always validated by the API.
export function questionIssues(q: { type: string; content: any; answerKey: any }): string[] {
  const issues: string[] = [],
    c = q.content,
    key = q.answerKey;
  const norm = (s: unknown) =>
    String(s ?? '')
      .normalize('NFC')
      .trim()
      .toLocaleLowerCase('vi');
  if (!norm(c.text)) issues.push('Nhập nội dung câu hỏi.');
  if (q.type === 'MATCHING') {
    const left = c.left ?? [],
      right = c.right ?? [],
      pairs = key.pairs ?? [];
    if (left.length < 3 || left.length > 6 || left.length !== right.length)
      issues.push('Cần từ 3 đến 6 cặp.');
    for (const [label, rows] of [
      ['trái', left],
      ['phải', right],
    ] as const) {
      if (rows.some((r: any) => !norm(r.text))) issues.push('Điền đủ vế ' + label + '.');
      if (new Set(rows.map((r: any) => norm(r.text))).size !== rows.length)
        issues.push('Các vế ' + label + ' phải khác nhau.');
    }
    if (
      pairs.length !== left.length ||
      new Set(pairs.map((p: any) => p.leftId)).size !== left.length ||
      new Set(pairs.map((p: any) => p.rightId)).size !== right.length ||
      pairs.some(
        (p: any) =>
          !left.some((r: any) => r.id === p.leftId) || !right.some((r: any) => r.id === p.rightId),
      )
    )
      issues.push('Mỗi thẻ phải có đúng một cặp.');
  } else {
    const options = c.options ?? [];
    if (options.length < 2 || options.length > 4) issues.push('Cần từ 2 đến 4 đáp án.');
    if (options.some((o: any) => !norm(o.text))) issues.push('Điền đủ các đáp án.');
    if (new Set(options.map((o: any) => norm(o.text))).size !== options.length)
      issues.push('Các đáp án phải khác nhau.');
    if (!options.some((o: any) => o.id === key.optionId)) issues.push('Chọn đáp án đúng.');
  }
  return issues;
}
