import type { Lang } from '../i18n/translations';
import { LOCALE_MAP } from '../utils/helpers';

/*
 * What has changed in the app, day by day, newest first: opened from
 * Settings, About, as Oyama Journal's update log is. Written by hand, in the
 * reader's words and not the commit log's, and only what a reader would
 * notice goes in. A new day is a new entry at the top.
 *
 * Each line is written in English, Simplified and Traditional Chinese.
 * Cantonese reads the Traditional line; the other languages read the English
 * one, as the Credits page does, until someone writes theirs. A line may carry
 * any other language too, and it is used when present.
 */

export type UpdateLine = { en: string; zh: string; 'zh-TW': string } & Partial<Record<Lang, string>>;

export interface UpdateDay {
    /** The day, as 2026-12-03. */
    date: string;
    lines: UpdateLine[];
}

export const UPDATES: UpdateDay[] = [
    {
        date: '2026-12-28',
        lines: [
            {
                en: 'The Credits page now names everyone on this planet as the maintainer.',
                zh: '致谢页面的维护者现为 everyone on this planet。',
                'zh-TW': '致謝頁面的維護者現為 everyone on this planet。',
            },
            {
                en: 'The hosted site, hrt.mahiro.uk, is no longer available. It now offers only a download of all data, cloud backup included, as a single file.',
                zh: '托管网站 hrt.mahiro.uk 已停止服务，目前仅提供全部数据的下载，包括云端备份，保存为一个文件。',
                'zh-TW': '託管網站 hrt.mahiro.uk 已停止服務，目前僅提供全部資料的下載，包括雲端備份，儲存為一個檔案。',
            },
        ],
    },
    {
        date: '2026-12-23',
        lines: [
            {
                en: 'The target range can now be set, in Settings, General. Enter a minimum and maximum for estradiol or testosterone in either unit, start from the app default or the Australian guidance, or switch the range off. The Overview, its chart and the forecast all follow it, on this device. A page shared with someone else still shows the default range.',
                zh: '目标范围现可在设置的常规设置中自行设定。可用任一单位输入雌二醇或睾酮的上下限，也可采用应用默认值或澳大利亚指引作为起点，或关闭目标范围。概览、概览图表与预测均依此显示，该设置仅保存于本设备。分享给他人的页面仍显示默认范围。',
                'zh-TW': '目標範圍現可在設定的一般設定中自行設定。可用任一單位輸入雌二醇或睪固酮的上下限，也可採用應用程式預設值或澳洲指引作為起點，或關閉目標範圍。總覽、總覽圖表與預測均依此顯示，該設定僅儲存於本裝置。分享給他人的頁面仍顯示預設範圍。',
            },
            {
                en: 'Dose reminders, on the Plan page. Your browser shows a notification at the time you set for each medicine, and the times follow the plan and the log, so a dose logged early is not announced again. The notification names no medicine. The server receives only the times and the browser\u2019s push address, without your account or records. On iPhone and iPad the app has to be on the Home Screen. The calendar file remains available.',
                zh: '新增用药提醒，位于用药方案页面。浏览器会在您为每种药物设定的时间显示通知，提醒时间随用药方案与记录更新，提前记录的用药不会再次提醒。通知不提及任何药物。服务器仅收到提醒时间与浏览器的推送地址，不含您的账户与记录。在 iPhone 与 iPad 上，需先将应用添加到主屏幕。日历文件仍可使用。',
                'zh-TW': '新增用藥提醒，位於用藥方案頁面。瀏覽器會在您為每種藥物設定的時間顯示通知，提醒時間隨用藥方案與記錄更新，提前記錄的用藥不會再次提醒。通知不提及任何藥物。伺服器僅收到提醒時間與瀏覽器的推播位址，不含您的帳戶與記錄。在 iPhone 與 iPad 上，需先將應用程式加入主畫面。行事曆檔案仍可使用。',
            },
        ],
    },
    {
        date: '2026-12-22',
        lines: [
            {
                en: 'A year in review, in Settings, Data management, and from the Overview in December and January. It opens with an animated pixel winter landscape generated from the dose records: twelve ridges represent the months, ridge height indicates the relative estimated hormone level, and each tree represents one recorded dose. Below it are the totals, the estimated level over the year, what was taken and the lab results. It can be saved as an image, made on your device, and medicine names and lab results stay off that image unless you turn them on.',
                zh: '新增年度回顾，位于设置的数据管理，十二月与一月也可从概览进入。页首为依据用药记录生成的动态像素雪景：十二道山脊对应十二个月份，山脊高度表示激素估算浓度的相对高低，每棵树代表一次用药记录。下方列有总计、全年估算浓度、所用药物与化验结果。回顾可保存为图片，图片在您的设备上生成，除非您主动开启，不会包含药物名称与化验结果。',
                'zh-TW': '新增年度回顧，位於設定的資料管理，十二月與一月也可從總覽進入。頁首為依據用藥記錄產生的動態像素雪景：十二道山脊對應十二個月份，山脊高度表示荷爾蒙估算濃度的相對高低，每棵樹代表一次用藥記錄。下方列有總計、全年估算濃度、所用藥物與檢驗結果。回顧可儲存為圖片，圖片在您的裝置上產生，除非您主動開啟，不會包含藥物名稱與檢驗結果。',
            },
        ],
    },
    {
        date: '2026-12-21',
        lines: [
            {
                en: 'The hormone level timeline now draws a band around the estimated curve, showing how far the estimate typically falls from your own blood tests. It appears only once you have logged enough results for the calibration to measure that error, and the curve\u2019s name carries the figure. The target range keeps its two dashed lines and its label, and gives up the tint between them, since two tinted blocks in the one colour read as a muddle.',
                zh: '激素水平曲线现会在估算曲线周围绘制一条误差带，表示估算值与您本人化验结果之间的典型偏差。该带仅在化验结果足以估算该误差后出现，具体数值标于曲线名称之后。目标范围保留上下两条虚线与标签，不再填充中间的色块，因为同色的两块区域叠加难以分辨。',
                'zh-TW': '荷爾蒙水平曲線現會在估算曲線周圍繪製一條誤差帶，表示估算值與您本人檢驗結果之間的典型偏差。該帶僅在檢驗結果足以估算該誤差後出現，具體數值標於曲線名稱之後。目標範圍保留上下兩條虛線與標籤，不再填充中間的色塊，因為同色的兩塊區域疊加難以分辨。',
            },
        ],
    },
    {
        date: '2026-12-20',
        lines: [
            {
                en: 'The PDF report has a new layout in the style of the app. It opens with a summary of the current medicines and the latest lab results, and doses are grouped by month with their year and time. Medicines and routes are written out in full, and patches show their release rate rather than 0 mg.',
                zh: 'PDF 报告采用与应用一致的新版式。报告开头为当前用药与最近检查结果的摘要，用药记录按月分组并显示年份和时间。药物与给药途径以全称列出，贴片显示释放速率而不再显示 0 mg。',
                'zh-TW': 'PDF 報告採用與應用程式一致的新版式。報告開頭為目前用藥與最近檢驗結果的摘要，用藥紀錄按月分組並顯示年份和時間。藥物與給藥途徑以全稱列出，貼片顯示釋放速率而不再顯示 0 mg。',
            },
            {
                en: 'Security changes on an account with a passkey (changing the password, adding or removing a passkey, new backup codes, turning on an authenticator, deleting the account, approving a device) now confirm with the passkey, rather than a code you may not have. Backup codes still work on the same screens.',
                zh: '设有通行密钥的账户在执行安全相关操作时（修改密码、添加或删除通行密钥、重新生成备份码、启用验证器、删除账户、批准新设备），现改为直接使用通行密钥确认，不再要求输入可能并不存在的验证码。上述操作仍可使用备份码。',
                'zh-TW': '設有通行密鑰的帳戶在執行安全相關操作時（修改密碼、新增或刪除通行密鑰、重新產生備份碼、啟用驗證器、刪除帳戶、核准新裝置），現改為直接使用通行密鑰確認，不再要求輸入可能並不存在的驗證碼。上述操作仍可使用備份碼。',
            },
            {
                en: 'Swiping back from the edge of the screen on iPhone and iPad no longer shows the page you left for a moment and slides it away a second time.',
                zh: '在 iPhone 和 iPad 上从屏幕边缘滑动返回时，刚离开的页面不再短暂重现并再次滑出。',
                'zh-TW': '在 iPhone 和 iPad 上從螢幕邊緣滑動返回時，剛離開的頁面不再短暫重現並再次滑出。',
            },
        ],
    },
    {
        date: '2026-12-19',
        lines: [
            {
                en: 'Below the button on the Save as image page there is now a note. Such pictures have their reach restricted or are removed on Douyin. Should this happen to yours, the fault was never yours.',
                zh: '“保存为图片”页面的按钮下方新增一段说明。此类图片在抖音上会被限制流量或删除。如您遇到此种情况，错的从来不是您。',
                'zh-TW': '「儲存為圖片」頁面的按鈕下方新增一段說明。此類圖片在抖音上會被限制流量或刪除。如您遇到此種情況，錯的從來不是您。',
            },
        ],
    },
    {
        date: '2026-12-14',
        lines: [
            {
                en: 'A small pixel snowwoman, with a pink bow and a red scarf, now stands beside the Overview title for the holidays.',
                zh: '概览标题旁新增一个佩戴粉色蝴蝶结与红色围巾的像素雪人，以迎接节日。',
                'zh-TW': '總覽標題旁新增一個佩戴粉色蝴蝶結與紅色圍巾的像素雪人，以迎接節日。',
            },
            {
                en: 'On the Overview, the "Current estimated level" heading is gone. A small "Est." beside the first reading opens the same explanation, so the numbers sit higher on the screen.',
                zh: '概览页移除了“当前估算血药浓度”标题行，改为在首个读数旁显示小字“估算”，点击后仍可查看相同说明，读数位置亦相应上移。',
                'zh-TW': '總覽頁移除了「目前估算血藥濃度」標題行，改為在首個讀數旁顯示小字「估算」，點選後仍可查看相同說明，讀數位置亦相應上移。',
            },
            {
                en: 'On phones, pages no longer bounce past their top or bottom edge when you scroll.',
                zh: '在手机上滚动时，页面不再越过顶部或底部回弹。',
                'zh-TW': '在手機上捲動時，頁面不再越過頂部或底部回彈。',
            },
        ],
    },
    {
        date: '2026-12-13',
        lines: [
            {
                en: 'With a forecast shown on the Overview, the dashed line now uses the clearance fitted from your lab results, also after earlier doses have worn off. With no planned doses it shows how the recorded ones wear off.',
                zh: '概览页显示预测时，虚线现采用根据化验结果拟合得出的清除率，较早的剂量消退后亦同。没有计划剂量时，虚线显示已记录剂量的消退过程。',
                'zh-TW': '總覽頁顯示預測時，虛線現採用根據化驗結果擬合得出的清除率，較早的劑量消退後亦同。沒有計劃劑量時，虛線顯示已記錄劑量的消退過程。',
            },
            {
                en: 'Editing only the dose or frequency of a sublingual plan item keeps its custom absorption as it was.',
                zh: '编辑舌下含服计划时，仅修改剂量或频率不再改变原有的自定义吸收比例。',
                'zh-TW': '編輯舌下含服計劃時，僅修改劑量或頻率不再改變原有的自訂吸收比例。',
            },
            {
                en: 'Merging an older complete backup no longer switches your calibration method or history mode back to the backup’s older settings.',
                zh: '合并较旧的完整备份时，校准方法和历史模式不再恢复为备份中的旧设置。',
                'zh-TW': '合併較舊的完整備份時，校準方法和歷史模式不再還原為備份中的舊設定。',
            },
        ],
    },
    {
        date: '2026-12-12',
        lines: [
            {
                en: 'Save as image on the Overview now opens a preview: choose the range and what the image shows, such as the current levels, target range, lab results, doses or forecast, and see it change before you save.',
                zh: '概览页的“保存为图片”现会先打开预览：您可选择时间范围以及图片所显示的内容，例如当前浓度、目标范围、化验结果、用药记录或预测，并在保存前查看效果。',
                'zh-TW': '總覽頁的「儲存為圖片」現會先開啟預覽：您可選擇時間範圍以及圖片所顯示的內容，例如目前濃度、目標範圍、化驗結果、用藥紀錄或預測，並在儲存前查看效果。',
            },
            {
                en: 'The Christmas lights stay still when you change pages, and keep blinking in step instead of starting over.',
                zh: '切换页面时，圣诞彩灯不再随之移动，闪烁节奏亦保持连续，不再重新开始。',
                'zh-TW': '切換頁面時，聖誕彩燈不再隨之移動，閃爍節奏亦保持連續，不再重新開始。',
            },
            {
                en: 'The snow in the title bar no longer starts over or slides away when you change pages; it keeps falling where it was.',
                zh: '切换页面时，标题栏中的飘雪不再重新开始或随页面滑出，而是保持原有状态继续飘落。',
                'zh-TW': '切換頁面時，標題列中的飄雪不再重新開始或隨頁面滑出，而是保持原有狀態繼續飄落。',
            },
            {
                en: 'The Transparency page has been taken down and no longer appears under Settings › About.',
                zh: '透明度页面已下线，“设置”›“关于”中不再显示。',
                'zh-TW': '透明度頁面已下線，「設定」›「關於」中不再顯示。',
            },
        ],
    },
    {
        date: '2026-12-07',
        lines: [
            {
                en: 'Signing out asks whether to keep this device’s records, and keeping them is the default.',
                zh: '退出登录时将询问是否保留本机记录，默认保留。',
                'zh-TW': '登出時將詢問是否保留本機紀錄，預設保留。',
            },
            {
                en: 'Passkey sign-in now asks the authenticator to verify you with a PIN or biometric, rather than only a tap.',
                zh: '通行密钥登录现要求验证器通过 PIN 或生物识别确认您的身份，不再仅要求轻触。',
                'zh-TW': '通行密鑰登入現要求驗證器透過 PIN 或生物識別確認您的身分，不再僅要求輕觸。',
            },
            {
                en: 'Enabling two-factor authentication on an account that already has a passkey or backup codes now asks for that second factor first.',
                zh: '在已设有通行密钥或备份码的账户上启用双重认证时，现须先验证已有的第二因素。',
                'zh-TW': '在已設有通行密鑰或備份碼的帳戶上啟用雙重驗證時，現須先驗證已有的第二因素。',
            },
            {
                en: 'A deleted quick dose or supply stays deleted after the next save or cloud merge.',
                zh: '已删除的快捷剂量或库存，在下次保存或云端合并后仍保持删除状态。',
                'zh-TW': '已刪除的快捷劑量或庫存，在下次儲存或雲端合併後仍保持刪除狀態。',
            },
            {
                en: 'Deleting an account also removes its paired devices, trusted addresses and login-lockout rows.',
                zh: '删除账户时，将一并清除已配对设备、受信任地址和登录锁定记录。',
                'zh-TW': '刪除帳戶時，將一併清除已配對裝置、受信任位址和登入鎖定紀錄。',
            },
            {
                en: 'An older unencrypted cloud backup is accepted with a warning and encrypted the next time this device saves.',
                zh: '旧版未加密的云端备份可被接受并显示提示，此设备下次保存时将改为加密存储。',
                'zh-TW': '舊版未加密的雲端備份可被接受並顯示提示，此裝置下次儲存時將改為加密儲存。',
            },
            {
                en: 'After signing in, records this device saved while you were signed out can be imported into your account from the Account page. The signed-out copy stays on the device.',
                zh: '登录后，可在“账户”页面将此设备在未登录期间保存的记录导入账户，未登录的副本仍保留在设备上。',
                'zh-TW': '登入後，可在「帳戶」頁面將此裝置在未登入期間儲存的紀錄匯入帳戶，未登入的副本仍保留在裝置上。',
            },
            {
                en: 'The Account page has a Local data diagnostics page that shows what this browser still holds and can download a recovery snapshot. It only reads and changes nothing.',
                zh: '“账户”页面新增“本机数据诊断”，可查看此浏览器中仍保存的内容，并下载恢复快照。该功能仅读取数据，不作任何改动。',
                'zh-TW': '「帳戶」頁面新增「本機資料診斷」，可查看此瀏覽器中仍儲存的內容，並下載復原快照。該功能僅讀取資料，不作任何改動。',
            },
            {
                en: 'Changing your password re-encrypts the cloud backup and live share links with the new password, and tells you if any of them could not be.',
                zh: '修改密码时，云端备份和实时分享链接将使用新密码重新加密；如有未能完成的项目，应用将予以提示。',
                'zh-TW': '修改密碼時，雲端備份和即時分享連結將使用新密碼重新加密；如有未能完成的項目，應用程式將予以提示。',
            },
            {
                en: 'Uploading, retiring or revoking a key in the F2F keyring, and approving a new hrt-tool device, asks for your password again first, and a two-factor code if that is on.',
                zh: '在 F2F 密钥环中上传、停用或撤销密钥，以及批准新的 hrt-tool 设备时，须先再次输入密码；如已启用双重认证，还须输入验证码。',
                'zh-TW': '在 F2F 公鑰圈中上傳、停用或撤銷金鑰，以及核准新的 hrt-tool 裝置時，須先再次輸入密碼；如已啟用雙重驗證，還須輸入驗證碼。',
            },
            {
                en: 'The donation card on the Community funding vote page shows a Monero QR code you can scan with a wallet, and the address in short groups that are easier to check.',
                zh: '“社区资助投票”页面的捐赠卡片新增可供钱包扫描的门罗币二维码，地址亦分组显示，便于核对。',
                'zh-TW': '「社群資助投票」頁面的捐贈卡片新增可供錢包掃描的門羅幣 QR Code，位址亦分組顯示，便於核對。',
            },
            {
                en: 'Share links also work in browsers without built-in compression, such as older browsers and some Tor Browser setups.',
                zh: '分享链接现可在不具备内置压缩功能的浏览器中使用，例如较旧的浏览器以及部分 Tor 浏览器配置。',
                'zh-TW': '分享連結現可在不具備內建壓縮功能的瀏覽器中使用，例如較舊的瀏覽器以及部分 Tor 瀏覽器設定。',
            },
            {
                en: 'The Account, local data diagnostics and import screens are now in Traditional Chinese too.',
                zh: '“账户”、本机数据诊断和导入界面现已提供繁体中文版本。',
                'zh-TW': '「帳戶」、本機資料診斷和匯入界面現已提供繁體中文版本。',
            },
        ],
    },
    {
        date: '2026-12-06',
        lines: [
            {
                en: 'A bicalutamide dose no longer shows an “E2 equivalent” when logged or edited, as cyproterone’s never did: bicalutamide contains no estradiol.',
                zh: '记录或编辑比卡鲁胺时不再显示“等效 E2”换算，与醋酸环丙孕酮一致：比卡鲁胺不含雌二醇。',
                'zh-TW': '記錄或編輯比卡魯胺時不再顯示「等效 E2」換算，與醋酸環丙孕酮一致：比卡魯胺不含雌二醇。',
            },
            {
                en: 'With bicalutamide in the medication plan, What-if on the Overview no longer starts from bicalutamide as if it were the estrogen. It starts from the estrogen in the plan instead.',
                zh: '用药方案中包含比卡鲁胺时，“概览”中的“方案试算”不再将比卡鲁胺视为雌激素作为起点，而是以方案中的雌激素为起点。',
                'zh-TW': '用藥方案中包含比卡魯胺時，「總覽」中的「方案試算」不再將比卡魯胺視為雌激素作為起點，而是以方案中的雌激素為起點。',
            },
            {
                en: 'A sublingual drug in the medication plan can have its own hold time in minutes, as a logged dose can.',
                zh: '用药方案中的舌下用药可单独填写含服分钟数，与记录用药时一致。',
                'zh-TW': '用藥方案中的舌下用藥可單獨填寫含服分鐘數，與記錄用藥時一致。',
            },
            {
                en: 'Another rhythm in the medication plan can be in half days, such as every 1.5 days for twice every 3 days. The Overview then marks the right days as due.',
                zh: '用药方案的“其他频率”支持以半天为单位，例如每 1.5 天一次，即 3 天 2 次。“概览”将按此频率提示应用药的日期。',
                'zh-TW': '用藥方案的「其他頻率」支援以半天為單位，例如每 1.5 天一次，即 3 天 2 次。「總覽」將按此頻率提示應用藥的日期。',
            },
            {
                en: 'The Overview chart has a Forecast button under its dates, which turns the prediction curve on and off without going to Settings.',
                zh: '“概览”图表的日期下方新增“预测”按钮，可直接开启或关闭预测曲线，无需前往“设置”。',
                'zh-TW': '「總覽」圖表的日期下方新增「預測」按鈕，可直接開啟或關閉預測曲線，無需前往「設定」。',
            },
        ],
    },
    {
        date: '2026-12-04',
        lines: [
            {
                en: 'Save as image on the Overview draws a clearer picture. The picture shows the past 7 days, with the levels expected next drawn dashed, with CPA’s current level beside estradiol’s, doses as small ticks under each chart, and shorter dates. The target range’s name sits beside the chart instead of over the curve.',
                zh: '“概览”中“保存为图片”所生成的图片更为清晰。图片显示过去 7 天，此后的预计浓度以虚线绘制，醋酸环丙孕酮的当前浓度与雌二醇并列显示，用药以各图下方的小刻度标示，日期格式更为简短，“目标范围”字样移至图表右侧，不再覆盖曲线。',
                'zh-TW': '「總覽」中「儲存為圖片」所產生的圖片更為清晰。圖片顯示過去 7 天，此後的預計濃度以虛線繪製，醋酸環丙孕酮的目前濃度與雌二醇並列顯示，用藥以各圖下方的小刻度標示，日期格式更為簡短，「目標範圍」字樣移至圖表右側，不再覆蓋曲線。',
            },
        ],
    },
    {
        date: '2026-12-03',
        lines: [
            {
                en: 'Until 6 January the pixel cats wear Christmas hats with a sprig of holly, and each page’s title bar has a string of pixel lights and light falling snow. It can be turned off in Settings, General.',
                zh: '至 1 月 6 日止，像素猫佩戴饰有冬青的圣诞帽，各页面标题栏显示像素彩灯与飘雪。可在“设置”的“常规设置”中关闭。',
                'zh-TW': '至 1 月 6 日止，像素貓佩戴飾有冬青的聖誕帽，各頁面標題列顯示像素彩燈與飄雪。可在「設定」的「一般設定」中關閉。',
            },
            {
                en: 'Buttons, tabs, menus, labels and icons no longer pick up a highlight when pressed long or dragged across, as in an app. What you type, the guides and this log can still be selected and copied.',
                zh: '按钮、标签页、菜单、标签文字和图标在长按或拖动经过时不再被选中高亮，操作体验更接近原生应用。输入框中的内容、指南和本更新记录仍可选中并复制。',
                'zh-TW': '按鈕、分頁、選單、標籤文字和圖示在長按或拖動經過時不再被選取並醒目提示，操作體驗更接近原生應用程式。輸入框中的內容、指南和本更新紀錄仍可選取並複製。',
            },
            {
                en: 'This update log.',
                zh: '新增本更新记录。',
                'zh-TW': '新增本更新紀錄。',
            },
        ],
    },
    {
        date: '2026-12-02',
        lines: [
            {
                en: 'An HRT guide sits in Settings, About, beside Everyday security, in English, Russian and Simplified Chinese.',
                zh: '“设置”的“关于”中新增“HRT 用药指南”，位于“日常操作与安全”旁，提供英文、俄文和简体中文版本。',
                'zh-TW': '「設定」的「關於」中新增「HRT 用藥指南」，位於「日常操作與安全」旁，提供英文、俄文和簡體中文版本。',
            },
        ],
    },
    {
        date: '2026-12-01',
        lines: [
            {
                en: 'Picking a row in a list closes it, so a choice takes one tap, and only one list or date picker is open at a time.',
                zh: '在列表中选择一行后，列表随即收起，仅需点击一次即可完成选择；同一时间仅展开一个列表或日期选择器。',
                'zh-TW': '在列表中選擇一行後，列表隨即收起，僅需點選一次即可完成選擇；同一時間僅展開一個列表或日期選擇器。',
            },
            {
                en: 'With a list open, typing the first letters of an option jumps to it.',
                zh: '列表展开时，输入选项的前几个字母即可跳转至该选项。',
                'zh-TW': '列表展開時，輸入選項的前幾個字母即可跳轉至該選項。',
            },
            {
                en: 'Signing out now asks for confirmation.',
                zh: '退出登录前将先行确认。',
                'zh-TW': '登出前將先行確認。',
            },
            {
                en: 'The estradiol route menu no longer offers testosterone’s routes, and nasal, subcutaneous and pellet have names in every language.',
                zh: '雌二醇的给药途径菜单不再显示睾酮的途径；鼻喷、皮下和埋植在各语言中均已有相应名称。',
                'zh-TW': '雌二醇的給藥途徑選單不再顯示睪固酮的途徑；鼻噴、皮下和埋植在各語言中均已有相應名稱。',
            },
        ],
    },
    {
        date: '2026-11-30',
        lines: [
            {
                en: 'The desktop app moves to Tauri 2, closing two security advisories in what it is built on.',
                zh: '桌面版升级至 Tauri 2，解决了依赖组件中的两项安全公告。',
                'zh-TW': '桌面版升級至 Tauri 2，解決了依賴元件中的兩項安全公告。',
            },
        ],
    },
    {
        date: '2026-11-25',
        lines: [
            {
                en: 'Installing the app downloads only what it needs to open; each page is kept for offline use the first time it is visited.',
                zh: '安装应用时仅下载启动所需的内容，其他页面在首次打开后缓存，以供离线使用。',
                'zh-TW': '安裝應用程式時僅下載啟動所需的內容，其他頁面在首次開啟後快取，以供離線使用。',
            },
        ],
    },
    {
        date: '2026-11-19',
        lines: [
            {
                en: 'The readings on the Overview transition smoothly to their new values when they change.',
                zh: '概览中的读数变化时，将平滑滚动至新的数值。',
                'zh-TW': '總覽中的讀數變化時，將平滑捲動至新的數值。',
            },
            {
                en: 'The Transparency page lays out properly again and shows registration times correctly.',
                zh: '透明度页面的排版已恢复正常，注册时间的显示亦已修正。',
                'zh-TW': '透明度頁面的排版已恢復正常，註冊時間的顯示亦已修正。',
            },
        ],
    },
    {
        date: '2026-11-18',
        lines: [
            {
                en: 'The app opens faster: each page loads when it is first opened.',
                zh: '应用启动速度提升：各页面在首次打开时方才加载。',
                'zh-TW': '應用程式啟動速度提升：各頁面在首次開啟時方才載入。',
            },
            {
                en: 'Shared links are always encrypted in the browser, and deleting an account that has a second factor asks for it.',
                zh: '分享链接一律在浏览器中加密；删除设有第二因素的账户时，须先验证该因素。',
                'zh-TW': '分享連結一律在瀏覽器中加密；刪除設有第二因素的帳戶時，須先驗證該因素。',
            },
        ],
    },
    {
        date: '2026-11-17',
        lines: [
            {
                en: 'Body weight now changes how fast estradiol is cleared, scaled the way it is for other drugs.',
                zh: '体重现会影响雌二醇的清除速度，并按照其他药物通用的方式进行缩放。',
                'zh-TW': '體重現會影響雌二醇的清除速度，並按照其他藥物通用的方式進行縮放。',
            },
            {
                en: 'The age adjustment uses age bands and a gradual change through puberty in place of a hard cut-off at 19, and says which band applies.',
                zh: '年龄校正改用年龄段，并在青春期内逐步过渡，不再以 19 岁为硬性分界，同时说明所适用的年龄段。',
                'zh-TW': '年齡校正改用年齡段，並在青春期內逐步過渡，不再以 19 歲為硬性分界，同時說明所適用的年齡段。',
            },
        ],
    },
    {
        date: '2026-11-15',
        lines: [
            {
                en: 'Sign-in fields keep their lines when the browser fills them in.',
                zh: '浏览器自动填写后，登录输入框的下划线不再消失。',
                'zh-TW': '瀏覽器自動填寫後，登入輸入框的底線不再消失。',
            },
        ],
    },
    {
        date: '2026-11-14',
        lines: [
            {
                en: 'The project can be supported with Monero, and other coins are swapped to it through Trocador. Support this project is in Settings, General.',
                zh: '本项目现可通过门罗币提供支持，其他币种将经由 Trocador 兑换为门罗币。“支持这个项目”位于“设置”的“常规设置”中。',
                'zh-TW': '本專案現可透過門羅幣提供支持，其他幣種將經由 Trocador 兌換為門羅幣。「支持這個專案」位於「設定」的「一般設定」中。',
            },
            {
                en: 'Everyday security has a new scenario on guilt traps, and how to step out of them instead of proving yourself.',
                zh: '“日常操作与安全”新增关于内疚陷阱的情境，说明如何抽身，而非自证。',
                'zh-TW': '「日常操作與安全」新增關於內疚陷阱的情境，說明如何抽身，而非自證。',
            },
        ],
    },
    {
        date: '2026-11-12',
        lines: [
            {
                en: 'Sublingual estradiol peaks sooner and falls faster, as studies measure it: 1 mg now peaks at about 40 minutes instead of an hour.',
                zh: '舌下雌二醇的峰值出现更早、下降更快，与研究测定结果一致：1 mg 的峰值现约为 40 分钟，而非 1 小时。',
                'zh-TW': '舌下雌二醇的峰值出現更早、下降更快，與研究測定結果一致：1 mg 的峰值現約為 40 分鐘，而非 1 小時。',
            },
        ],
    },
    {
        date: '2026-11-11',
        lines: [
            {
                en: 'Personal calibration, a new way to fit the model to your own labs, with a guide to how it works.',
                zh: '新增个人校准，可使用您本人的化验结果拟合模型，并附有说明其原理的指南。',
                'zh-TW': '新增個人校準，可使用您本人的化驗結果擬合模型，並附有說明其原理的指南。',
            },
            {
                en: 'A lab’s test method is picked from a list.',
                zh: '化验的检测方法改为从列表中选择。',
                'zh-TW': '化驗的檢測方法改為從列表中選擇。',
            },
            {
                en: 'On a phone the bottom bar hides while you read down a page and reappears when you scroll up.',
                zh: '在手机上向下阅读时，底部导航栏自动隐藏，向上滚动时重新显示。',
                'zh-TW': '在手機上向下閱讀時，底部導覽列自動隱藏，向上捲動時重新顯示。',
            },
            {
                en: 'The calibration method and the age adjustment sync between devices.',
                zh: '校准方法和年龄校正现可在设备之间同步。',
                'zh-TW': '校準方法和年齡校正現可在裝置之間同步。',
            },
        ],
    },
    {
        date: '2026-11-09',
        lines: [
            {
                en: 'Everyday security is in every language, with more on high-threat situations, body safety, transmasculine people and safer networks.',
                zh: '“日常操作与安全”现已提供所有语言的版本，并补充了高威胁情境、身体安全、跨性别男性以及更安全网络等内容。',
                'zh-TW': '「日常操作與安全」現已提供所有語言的版本，並補充了高威脅情境、身體安全、跨性別男性以及更安全網路等內容。',
            },
            {
                en: 'Backups keep working while a server is waiting on an update.',
                zh: '服务器等待更新期间，备份功能仍可正常使用。',
                'zh-TW': '伺服器等待更新期間，備份功能仍可正常使用。',
            },
        ],
    },
    {
        date: '2026-11-08',
        lines: [
            {
                en: 'The app is now available in Russian and Ukrainian.',
                zh: '应用新增俄语和乌克兰语支持。',
                'zh-TW': '應用程式新增俄語和烏克蘭語支援。',
            },
            {
                en: 'The model explanation opens inside the app, and its charts glide between steps.',
                zh: '模型说明现于应用内打开，图表在各步骤之间平滑过渡。',
                'zh-TW': '模型說明現於應用程式內開啟，圖表在各步驟之間平滑過渡。',
            },
            {
                en: 'On a phone turned sideways or a touch laptop, the readings sit beside the chart.',
                zh: '手机横置或使用触屏笔记本电脑时，读数显示于图表旁。',
                'zh-TW': '手機橫放或使用觸控筆電時，讀數顯示於圖表旁。',
            },
            {
                en: 'Wrong numbers in the model demos are fixed.',
                zh: '修正了模型演示中的错误数值。',
                'zh-TW': '修正了模型演示中的錯誤數值。',
            },
        ],
    },
    {
        date: '2026-11-07',
        lines: [
            {
                en: 'Chemiluminescence can be chosen as a lab’s test method.',
                zh: '化验的检测方法可选择化学发光法。',
                'zh-TW': '化驗的檢測方法可選擇化學發光法。',
            },
        ],
    },
    {
        date: '2026-11-06',
        lines: [
            {
                en: 'A browser with JavaScript off, or Tor Browser on its safest setting, is told why the app cannot run.',
                zh: '在已关闭 JavaScript 的浏览器或采用最高安全级别的 Tor 浏览器中，将显示应用无法运行的原因。',
                'zh-TW': '在已關閉 JavaScript 的瀏覽器或採用最高安全級別的 Tor 瀏覽器中，將顯示應用程式無法執行的原因。',
            },
        ],
    },
    {
        date: '2026-11-05',
        lines: [
            {
                en: 'Everyday security and the model pages match the rest of the app, and its Traditional Chinese is complete.',
                zh: '“日常操作与安全”和模型页面的样式现与应用其他部分保持一致，繁体中文版亦已补全。',
                'zh-TW': '「日常操作與安全」和模型頁面的樣式現與應用程式其他部分保持一致，繁體中文版亦已補全。',
            },
            {
                en: 'The single dose working is typeset as formulas.',
                zh: '单次剂量的计算过程改用公式排版。',
                'zh-TW': '單次劑量的計算過程改用公式排版。',
            },
            {
                en: 'A switch’s knob stops at the same place at every screen size.',
                zh: '开关的圆形滑块在任何屏幕尺寸下均停于同一位置。',
                'zh-TW': '開關的圓形滑塊在任何螢幕尺寸下均停於同一位置。',
            },
        ],
    },
];

/** A line in the reader's language: their own, else Cantonese reads Traditional, else English. */
export const updateText = (line: UpdateLine, lang: Lang): string =>
    line[lang] ?? (lang === 'yue' ? line['zh-TW'] : line.en);

/** The language a line actually came out in, for the element's lang attribute. */
export const updateLang = (line: UpdateLine, lang: Lang): Lang =>
    line[lang] ? lang : lang === 'yue' ? 'zh-TW' : 'en';

/** A day as the reader's language writes it: 3 December 2026, 2026年12月3日. */
export const updateDay = (date: string, lang: Lang) =>
    new Date(`${date}T00:00:00`).toLocaleDateString(LOCALE_MAP[lang] || 'en-US', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
    });

/** The newest day in the log, for the row in Settings that opens it. */
export const latestUpdate = (lang: Lang) => updateDay(UPDATES[0].date, lang);
