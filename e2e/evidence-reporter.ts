import { copyFile, mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type {
  FullResult,
  Reporter,
  Suite,
  FullConfig,
} from '@playwright/test/reporter';

const statusLabels = {
  passed: '成功',
  failed: '失敗',
  timedOut: 'タイムアウト',
  timedout: 'タイムアウト',
  skipped: 'スキップ',
  interrupted: '中断',
};

export default class EvidenceReporter implements Reporter {
  private suite!: Suite;

  onBegin(_config: FullConfig, suite: Suite) {
    this.suite = suite;
  }

  async onEnd(run: FullResult) {
    const output = path.resolve('test-results/evidence');
    await mkdir(path.join(output, 'images'), { recursive: true });
    const tests = this.suite.allTests();
    const lines = [
      '# PMAPP E2Eテスト実行記録',
      '',
      `- 実行開始（UTC） ${run.startTime.toISOString()}`,
      `- 環境 Chromium・モックAPI`,
      `- 実行結果 ${statusLabels[run.status]}（対象 ${tests.length} 件）`,
      '',
    ];
    for (const [index, test] of tests.entries()) {
      const attempt = test.results.at(-1);
      const number = String(index + 1).padStart(2, '0');
      lines.push(
        `## ${number}. ${test.title}`,
        '',
        `- テストファイル \`${path.basename(test.location.file)}\``,
        `- 結果 ${attempt ? statusLabels[attempt.status] : '未実行'}`,
        ''
      );
      const images =
        attempt?.attachments.filter((a) => a.contentType === 'image/png') ?? [];
      for (const [i, image] of images.entries()) {
        const file = `images/${number}-${i + 1}.png`;
        const dest = path.join(output, file);
        if (image.body) await writeFile(dest, image.body);
        else if (image.path) await copyFile(image.path, dest);
        else throw new Error(`画像を読み込めません: ${image.name}`);
        lines.push(image.name, '', `![${image.name}](${file})`, '');
      }
      if (!images.length) lines.push('取得済みのキャプチャはありません。', '');
    }
    await writeFile(path.join(output, 'README.md'), lines.join('\n'));
  }
}
