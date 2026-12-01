import type { Metadata } from "next";
import "../secondary.css";

export const metadata: Metadata = { title: "このデモについて" };

export default function AboutPage() {
  return (
    <>
      <header className="page-heading">
        <h1>このデモについて</h1>
        <p>小さな事業所や店舗向けの夜間休日オンコール当番ボードです。</p>
      </header>

      <div className="secondary-columns">
        <section className="panel secondary-panel">
          <h2>デモ用の架空データです</h2>
          <p>
            「（架空）北口サポート」の拠点名、メンバー、当番および交代履歴は、このデモ用に作成した架空の内容です。
          </p>
          <p>
            最初の当番表は、開いた時点の日本時間を基準に生成します。日付と時刻の表示も日本時間です。
          </p>
        </section>
        <section className="panel secondary-panel">
          <h2>保存先</h2>
          <p>メンバーや当番の変更は、使用中のブラウザーの localStorage に保存します。</p>
          <dl className="about-details">
            <div>
              <dt>保存キー</dt>
              <dd>
                <code>orb:v1</code>
              </dd>
            </div>
            <div>
              <dt>作者</dt>
              <dd>きんじょー</dd>
            </div>
          </dl>
        </section>
      </div>
    </>
  );
}
