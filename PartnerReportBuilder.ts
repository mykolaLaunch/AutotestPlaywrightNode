
// Результат по одному направлению
interface DirectionResult {
    route_id: number;
    direction_name: string;
    date: string | null;
    status: 'passed' | 'failed' | 'skipped'; // ✅ ❌ 🚫
    comment?: string;
}

// Результат по одному партнёру
interface PartnerResult {
    partner: string;
    test_case: number;
    found: boolean; // true = хотя бы одно направление прошло
    directions: DirectionResult[];
}

/**
 * Отдельный билдер html контента для мейлов
 */
export class PartnerReportBuilder
{
    public buildHtmlReport(results: PartnerResult[]): string {
    const passedCount = results.filter(r => r.found).length;
    const failedCount = results.filter(r => !r.found).length;

    const rows = results.map(r => {
        const partnerStatus = r.found
            ? `<span style="color:#1a7a1a;">✅ ${this.escapeHtml(r.partner)}</span>`
            : `<span style="color:#cc0000;">❌ ${this.escapeHtml(r.partner)}</span>`;

        const directionRows = r.directions.map(d => {
            let statusIcon = '';
            let rowColor = '';
            if (d.status === 'passed') {
                statusIcon = '✅';
                rowColor = '#f0fff0';
            } else if (d.status === 'failed') {
                statusIcon = '❌';
                rowColor = '#fff0f0';
            } else {
                statusIcon = '🚫';
                rowColor = '#fffbe6';
            }

            const comment = d.comment && d.comment !== 'undefined'
                ? `<br><span style="color:#888;font-size:12px;">💬 ${this.escapeHtml(d.comment)}</span>`
                : '';

            return `
        <tr style="background:${rowColor};">
          <td style="padding:6px 10px;border-bottom:1px solid #eee;">${d.route_id}</td>
          <td style="padding:6px 10px;border-bottom:1px solid #eee;">${this.escapeHtml(d.direction_name)}${comment}</td>
          <td style="padding:6px 10px;border-bottom:1px solid #eee;">${d.date ?? '—'}</td>
          <td style="padding:6px 10px;border-bottom:1px solid #eee;text-align:center;">${statusIcon}</td>
        </tr>`;
        }).join('');

        return `
      <tr>
        <td colspan="4" style="padding:12px 10px 4px;font-size:15px;font-weight:bold;border-top:2px solid #ccc;">
          ${partnerStatus}
        </td>
      </tr>
      ${directionRows}`;
    }).join('');
    let result = '';
    result =  `
    <!DOCTYPE html>
    <html>
    <body style="font-family:Arial,sans-serif;font-size:14px;color:#222;">
      <h2 style="margin-bottom:4px;">🚌 Отчет по апи партнёрах</h2>
      <p style="margin:0 0 16px;">
        ✅ Успешно: <b>${passedCount}</b> &nbsp;|&nbsp; 
        ❌ Не успешно: <b style="color:#cc0000;">${failedCount}</b> &nbsp;|&nbsp; 
        Всего: <b>${results.length}</b>
        &nbsp;&nbsp;<span style="color:#888;font-size:12px;">${new Date().toLocaleString('ru-RU')}</span>
      </p>
      <table style="border-collapse:collapse;width:100%;max-width:800px;">
        <thead>
          <tr style="background:#f5f5f5;">
            <th style="padding:8px 10px;text-align:left;border-bottom:2px solid #ddd;">Route ID</th>
            <th style="padding:8px 10px;text-align:left;border-bottom:2px solid #ddd;">Направление</th>
            <th style="padding:8px 10px;text-align:left;border-bottom:2px solid #ddd;">Дата</th>
            <th style="padding:8px 10px;text-align:center;border-bottom:2px solid #ddd;">Статус</th>
          </tr>
        </thead>
        <tbody>
          ${rows}
        </tbody>
      </table>
    </body>
    </html>`;

    return result;
}

    private escapeHtml(str: string): string {
    return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}
}