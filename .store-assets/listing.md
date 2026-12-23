# Chrome Web Store 产品详情文案

Scribdown 应用商店上架文案，覆盖全部 10 种语言。主打**手绘纸感与舒适阅读体验**，简洁克制、零技术黑话，打开 Chrome Web Store 开发者后台按语言直接复制粘贴即可。

## 后台字段与素材对照

| 商店字段                            | 来源                                        | 操作                                                              |
| ----------------------------------- | ------------------------------------------- | ----------------------------------------------------------------- |
| 名称 Name                           | `manifest.json` 的 `__MSG_extName__`        | 自动从安装包读取，无需手填                                        |
| 摘要 Summary（≤132 字符）           | `manifest.json` 的 `__MSG_extDescription__` | 自动从安装包读取（来源：`packages/shared/src/i18n/messages.ts`）  |
| 详细说明 Description（≤16000 字符） | 商店后台逐语言填写                          | 按下方「一、详细说明」对应语言粘贴                                |
| 分类 Category                       | 商店后台                                    | 推荐 `Productivity`（效率工具）                                   |
| 官方主页 Homepage URL               | 商店后台                                    | `https://share-man-man.github.io/scribdown/en/`                   |
| 隐私政策 Privacy policy URL         | 商店后台                                    | `https://github.com/share-man-man/scribdown/blob/main/PRIVACY.md` |
| 隐私事项 Privacy practices          | 商店后台，仅英文                            | 按下方「二、隐私事项」填写（仅供商店审核）                        |

### 待上传商店图片清单

位于 `apps/browser-extension/.output/store-assets/out/`：

| 后台槽位                       | 尺寸         | 本地文件                                                                |
| ------------------------------ | ------------ | ----------------------------------------------------------------------- |
| 主截图 1（全文排版与目录侧栏） | `1280 × 800` | `apps/browser-extension/.output/store-assets/out/01-viewer.png`         |
| 主截图 2（代码高亮与一键复制） | `1280 × 800` | `apps/browser-extension/.output/store-assets/out/02-viewer-code.png`    |
| 主截图 3（流程图与交互查看）   | `1280 × 800` | `apps/browser-extension/.output/store-assets/out/03-viewer-mermaid.png` |
| 主截图 4（弹窗与本地自动刷新） | `1280 × 800` | `apps/browser-extension/.output/store-assets/out/04-popup.png`          |
| 小型宣传图块 Small promo tile  | `440 × 280`  | `apps/browser-extension/.output/store-assets/out/promo-small.png`       |
| 大型横幅 Marquee promo tile    | `1400 × 560` | `apps/browser-extension/.output/store-assets/out/promo-marquee.png`     |

---

## 一、详细说明（逐语言粘贴到商店后台）

### English (en)

```text
Turn plain .md pages into warm, hand-drawn reading notes — the moment you open them.

No setup, no clutter. Scribdown replaces Chrome's harsh plain-text view with soft paper texture, organic ink borders, and calm typography made for comfortable reading.

• Soft Paper & Moonlit Forest Mode: Switch effortlessly between light rice paper, Moonlit Forest dark mode, or system theme — down to hand-drawn icons, checkboxes, and crayon scrollbars.
• Beautiful, Clear Layout: Headings, callouts, tables, checklists, code blocks, math formulas, and hand-drawn flowcharts are neatly styled — click images or diagrams to inspect fullscreen.
• Effortless Reading Controls: Browse long docs with a resizable outline sidebar, tune page width and spacing, minimize the toolbar out of your way, copy any block in one click, or export a clean PDF.
• Works with Local Files: Enable "Allow access to file URLs" to preview local .md files with automatic refresh as you edit.
• Quiet & Private: Flip one switch to return to plain text anytime. No accounts, no tracking, no analytics — available in 10 languages and paired with a matching VS Code extension.

Website & Live Demo: https://share-man-man.github.io/scribdown/en/
VS Code Extension: https://marketplace.visualstudio.com/items?itemName=ShareManMan.scribdown-markdown-preview
GitHub: https://github.com/share-man-man/scribdown
```

### 简体中文 (zh-CN)

```text
让每一个打开的 .md 文档，瞬间变成温暖耐看的手绘笔记。

无需配置，没有干扰。Scribdown 用柔和的暖纸质感、细腻的手绘墨线与舒展的排版，替代浏览器冰冷的纯文本页面，让长文阅读更轻松、更专注。

• 柔和宣纸与月夜森林双主题：支持跟随系统或工具栏一键切换浅色/暗色主题，从边框、图标、复选框到蜡笔滚动条保持统一手稿质感。
• 清晰耐看的内容排版：标题、提示块、表格、任务清单、代码、公式与手绘流程图皆井然有序；图片与图表支持全屏撑满与无损矢量缩放。
• 顺手又克制的阅读工具：可折叠调宽的目录侧栏快速定位章节，页面宽度与排版松紧随心调节，支持最小化工具栏、一键复制与干净的分页 PDF 导出。
• 本地文件自动跟进：开启「允许访问文件网址」即可预览电脑上的 .md 文件，编辑保存后自动刷新。
• 随时关闭，隐私安心：弹窗一键切回纯文本；无账号、无追踪、无统计，支持 10 种界面语言，并提供同款 VS Code 插件。

在线体验：https://share-man-man.github.io/scribdown/
VS Code 插件：https://marketplace.visualstudio.com/items?itemName=ShareManMan.scribdown-markdown-preview
GitHub：https://github.com/share-man-man/scribdown
```

### 繁體中文 (zh-TW)

```text
讓每一個開啟的 .md 文件，瞬間變成溫暖耐看的手繪筆記。

無需設定，沒有干擾。Scribdown 以柔和的暖紙質感、細膩的手繪墨線與舒展排版，取代瀏覽器生硬的純文字畫面，讓長文閱讀更輕鬆、更專注。

• 柔和宣紙與月夜森林雙主題：支援跟隨系統或工具列一鍵切換淺色/暗色主題，從邊框、圖示、核取方塊到蠟筆捲軸都維持一致的手稿風格。
• 清晰耐看的內容排版：標題、提示區塊、表格、任務清單、程式碼、公式與手繪流程圖井然有序；圖片與圖表支援全螢幕撐滿與無損向量縮放。
• 順手又克制的閱讀工具：可收合調寬的目錄側欄快速跳轉章節，自由微調頁面寬度與閱讀疏密，支援最小化工具列、一鍵複製與乾淨的分頁 PDF 匯出。
• 本機檔案自動更新：開啟「允許存取檔案網址」即可預覽電腦中的 .md 檔案，編輯存檔後自動跟進。
• 隨時切換，隱私安心：彈出視窗一鍵回到純文字；無帳號、無追蹤、無統計，支援 10 種介面語言，並提供同款 VS Code 擴充功能。

線上體驗：https://share-man-man.github.io/scribdown/
VS Code 擴充功能：https://marketplace.visualstudio.com/items?itemName=ShareManMan.scribdown-markdown-preview
GitHub：https://github.com/share-man-man/scribdown
```

### 日本語 (ja)

```text
開いた .md ファイルを、温かみのある手描きノートのような読み心地へ。

設定も手間も不要。ブラウザの無味乾燥なテキスト表示を、やさしい紙の質感と手描き風の線、落ち着いた余白のレイアウトに瞬時に整えます。

• 暖かみのある紙とダークテーマ：ライト／ダークをシステムに合わせて自動切替。枠線、アイコン、チェックボックス、スクロールバーまで手描き調で統一。
• 見やすく美しい表現：見出し、コールアウト、表、チェックリスト、コード、数式、フローチャートをすっきり整理。画像や図は拡大・全画面表示に対応。
• 心地よい読書ツール：幅調整できる目次サイドバー、ページ幅や余白密度の調整、ワンクリックコピー、きれいな PDF 出力を搭載。
• ローカルファイルも自動更新：「ファイルの URL へのアクセスを許可する」をオンにすれば、手元の .md 編集に合わせて自動反映。
• いつでもオフ・安心設計：ワンタップで標準表示に戻せます。アカウント不要・追跡なし。10 言語対応、同じデザインの VS Code 拡張も用意。

公式サイト: https://share-man-man.github.io/scribdown/en/
VS Code 拡張機能: https://marketplace.visualstudio.com/items?itemName=ShareManMan.scribdown-markdown-preview
GitHub: https://github.com/share-man-man/scribdown
```

### 한국어 (ko)

```text
여는 순간, 밋밋한 .md 문서를 따뜻한 손그림 노트처럼 바꿔 줍니다.

별도 설정 없이 바로 사용하세요. 딱딱한 일반 텍스트 화면을 부드러운 종이 질감과 손그림 테두리, 편안한 타이포그래피로 정돈해 줍니다.

• 종이 & 야간 테마: 시스템 설정에 맞춰 라이트·다크 테마가 자동 전환되며, 테두리·아이콘·체크박스·스크롤바까지 손그림 감성으로 통일했습니다.
• 깔끔하고 보기 좋은 구성: 제목, 알림 박스, 표, 할 일 목록, 코드, 수식, 다이어그램을 정갈하게 표현하고, 이미지와 차트는 확대 및 전체 화면 보기를 지원합니다.
• 방해 없는 읽기 도구: 너비 조절 가능한 목차 사이드바, 화면 폭과 여백 밀도 조절, 원클릭 복사, 깔끔한 PDF 내보내기를 제공합니다.
• 로컬 파일 자동 새로 고침: "파일 URL에 대한 액세스 허용"을 켜면 PC의 .md 파일을 편집할 때마다 화면이 자동으로 따라옵니다.
• 간편한 전환과 개인정보 보호: 스위치 하나로 언제든 원본 텍스트로 전환. 계정·추적·통계 없음. 10개 언어 지원 및 동일한 VS Code 확장 제공.

웹사이트 및 체험: https://share-man-man.github.io/scribdown/en/
VS Code 확장: https://marketplace.visualstudio.com/items?itemName=ShareManMan.scribdown-markdown-preview
GitHub: https://github.com/share-man-man/scribdown
```

### Español (es)

```text
Convierte cualquier página .md en un cuaderno cálido y dibujado a mano en el instante en que la abres.

Sin configuraciones ni distracciones. Scribdown reemplaza el texto plano de Chrome por una textura de papel suave, trazos orgánicos y una tipografía pensada para leer con calma.

• Papel cálido y modo noche: Temas claro y oscuro sincronizados con tu sistema, con bordes, iconos, casillas y barras de desplazamiento dibujados a mano.
• Lectura clara y agradable: Títulos, avisos, tablas, listas, código, fórmulas y diagramas presentados con limpieza; haz clic en imágenes o gráficos para verlos en pantalla completa.
• Controles discretos: Índice lateral redimensionable, ancho de página y espaciado ajustables, copia en un clic y exportación limpia a PDF.
• Archivos locales al día: Activa «Permitir acceso a URL de archivo» para ver tus .md locales con actualización automática mientras editas.
• Sin estorbar y privado: Vuelve al texto plano con un clic. Sin cuentas ni rastreo, en 10 idiomas y con extensión a juego para VS Code.

Web y demo: https://share-man-man.github.io/scribdown/en/
Extensión VS Code: https://marketplace.visualstudio.com/items?itemName=ShareManMan.scribdown-markdown-preview
GitHub: https://github.com/share-man-man/scribdown
```

### Français (fr)

```text
Transformez instantanément chaque page .md en un carnet de lecture chaleureux, dessiné à la main.

Aucun réglage nécessaire. Scribdown remplace le texte brut de Chrome par un grain de papier doux, des bordures esquissées et une mise en page apaisante.

• Papier chaud et mode nuit : Thèmes clair et sombre adaptés automatiquement au système, jusqu'aux icônes, cases à cocher et barres de défilement dessinées à la main.
• Mise en page claire et soignée : Titres, encadrés, tableaux, listes, code, formules et schémas s'affichent avec élégance, avec zoom et plein écran pour les images et diagrammes.
• Outils de lecture discrets : Sommaire latéral redimensionnable, largeur et densité réglables, copie en un clic et export PDF propre.
• Fichiers locaux en direct : Activez « Autoriser l'accès aux URL de fichier » pour lire vos .md locaux avec rafraîchissement automatique.
• Léger et respectueux : Revenez au texte brut en un clic. Sans compte ni suivi, disponible en 10 langues et accompagné d'une extension VS Code assortie.

Site et démo : https://share-man-man.github.io/scribdown/en/
Extension VS Code : https://marketplace.visualstudio.com/items?itemName=ShareManMan.scribdown-markdown-preview
GitHub : https://github.com/share-man-man/scribdown
```

### Deutsch (de)

```text
Verwandelt schlichte .md-Seiten sofort in warme, handgezeichnete Lesenotizen.

Ohne Einrichtung, ohne Ballast. Scribdown ersetzt Chromes nüchterne Textansicht durch feine Papierstruktur, organische Linien und ruhige Typografie für entspanntes Lesen.

• Warmes Papier & Nachtmodus: Heller und dunkler Modus folgen automatisch dem System — inklusive handgezeichneter Rahmen, Icons, Checkboxen und Scrollleisten.
• Klar und ansprechend gestaltet: Überschriften, Hinweise, Tabellen, Checklisten, Code, Formeln und Diagramme sauber präsentiert; Bilder und Diagramme lassen sich zoomen und im Vollbild betrachten.
• Durchdachte Lesehilfen: Verstellbares Inhaltsverzeichnis, anpassbare Seitenbreite und Lesedichte, Ein-Klick-Kopieren und sauberer PDF-Export.
• Für lokale Dateien: Mit „Zugriff auf Datei-URLs zulassen“ bleiben lokale .md-Dateien beim Bearbeiten automatisch aktuell.
• Zurückhaltend & privat: Mit einem Klick zurück zum Klartext. Kein Konto, kein Tracking — in 10 Sprachen und passend auch für VS Code.

Website & Demo: https://share-man-man.github.io/scribdown/en/
VS Code Erweiterung: https://marketplace.visualstudio.com/items?itemName=ShareManMan.scribdown-markdown-preview
GitHub: https://github.com/share-man-man/scribdown
```

### Português (Brasil) (pt-BR)

```text
Transforme páginas .md simples em anotações acolhedoras com traço feito à mão no instante em que você abre o arquivo.

Sem configuração e sem poluição visual. O Scribdown substitui o texto puro do Chrome por textura de papel suave, bordas desenhadas à mão e leitura confortável.

• Papel aconchegante e modo noturno: Temas claro e escuro seguem seu sistema automaticamente, incluindo ícones, caixas de seleção e barras de rolagem desenhadas à mão.
• Visual limpo e agradável: Títulos, avisos, tabelas, listas, código, fórmulas e diagramas bem organizados — clique em imagens ou gráficos para ampliar em tela cheia.
• Ferramentas discretas de leitura: Sumário lateral redimensionável, largura e espaçamento ajustáveis, cópia em um clique e exportação limpa em PDF.
• Arquivos locais atualizados: Ative "Permitir acesso a URLs de arquivo" para ler seus .md locais com atualização automática enquanto edita.
• Sempre sob controle e privado: Volte ao texto puro com um clique. Sem conta, sem rastreamento, em 10 idiomas e com extensão igual para VS Code.

Site e demo: https://share-man-man.github.io/scribdown/en/
Extensão VS Code: https://marketplace.visualstudio.com/items?itemName=ShareManMan.scribdown-markdown-preview
GitHub: https://github.com/share-man-man/scribdown
```

### Русский (ru)

```text
Превращает обычные .md-страницы в уютные заметки в рисованном стиле в тот же миг, когда вы их открываете.

Никакой настройки и лишнего шума. Scribdown заменяет сухой текст Chrome мягкой бумажной фактурой, живыми штриховыми рамками и спокойной типографикой.

• Тёплая бумага и ночной режим: Светлая и тёмная темы автоматически подстраиваются под систему — вплоть до рисованных рамок, иконок, чекбоксов и полос прокрутки.
• Приятное и чистое оформление: Заголовки, выноски, таблицы, списки, код, формулы и схемы выглядят аккуратно; изображения и диаграммы можно приближать и открывать на весь экран.
• Удобные мелочи для чтения: Боковое оглавление с настраиваемой шириной, выбор ширины и плотности текста, копирование в один клик и аккуратный экспорт в PDF.
• Локальные файлы в реальном времени: Включите «Разрешить доступ к файлам по URL», чтобы локальные .md-файлы автоматически обновлялись по мере правки.
• Ненавязчиво и приватно: Один переключатель возвращает обычный текст. Без аккаунтов и слежки, 10 языков интерфейса и парное расширение для VS Code.

Сайт и демо: https://share-man-man.github.io/scribdown/en/
Расширение VS Code: https://marketplace.visualstudio.com/items?itemName=ShareManMan.scribdown-markdown-preview
GitHub: https://github.com/share-man-man/scribdown
```

---

## 二、隐私事项（Privacy practices 标签页，仅英文，供商店审核）

**Single purpose**

```text
Scribdown renders Markdown documents that the user opens in Chrome — both .md URLs on the web and local .md files — as calm, hand-drawn readable pages with a table of contents, interactive diagrams, and PDF export instead of plain text.
```

**Permission justification**

| 权限                                                   | 理由                                                                                                                                                                           |
| ------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `storage`                                              | `Stores the user's own preferences locally: whether the extension is enabled, the interface language, and whether local-file auto-refresh is enabled along with its interval.` |
| `alarms`                                               | `Schedules periodic re-reads of a local .md file for the auto-refresh feature so the rendered preview follows edits made in an external editor.`                               |
| `host_permissions` (`http://*/*.md`, `https://*/*.md`) | `Needed to replace Chrome's plain-text view of a Markdown URL with the rendered document. Only URLs ending in .md are matched.`                                                |
| `file:///*`                                            | `Needed to render and auto-refresh local Markdown files the user opens from disk. This is optional and only takes effect when the user enables "Allow access to file URLs".`   |

**Data usage**：全部不勾选（不收集、不传输任何用户数据）。

**Are you using remote code?** → `No, I am not using remote code`
