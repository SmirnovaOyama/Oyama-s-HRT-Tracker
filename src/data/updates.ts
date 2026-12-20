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
        date: '2026-12-20',
        lines: [
            {
                en: 'Security changes on an account with a passkey (changing the password, adding or removing a passkey, new backup codes, turning on an authenticator, deleting the account, approving a device) now confirm with the passkey, not a code you may not have. Backup codes still work on the same screens.',
                zh: '有通行密钥的账户在做安全相关的操作时（修改密码、添加或删除通行密钥、重新生成备份码、开启验证器、删除账户、批准新设备），现在会直接用通行密钥确认，不再要你输入可能并不存在的验证码。备份码在这些地方仍然可以用。',
                'zh-TW': '有通行密鑰的帳戶在做安全相關的操作時（修改密碼、新增或刪除通行密鑰、重新產生備份碼、開啟驗證器、刪除帳戶、核准新裝置），現在會直接用通行密鑰確認，不再要你輸入可能並不存在的驗證碼。備份碼在這些地方仍然可以用。',
            },
            {
                en: 'Swiping back from the edge of the screen on iPhone and iPad no longer shows the page you left for a moment and slides it away a second time.',
                zh: '在 iPhone 和 iPad 上从屏幕边缘滑动返回时，刚离开的页面不会再闪回来、再滑走一次了。',
                'zh-TW': '在 iPhone 和 iPad 上從螢幕邊緣滑動返回時，剛離開的頁面不會再閃回來、再滑走一次了。',
            },
        ],
    },
    {
        date: '2026-12-19',
        lines: [
            {
                en: 'Below the button on the Save as image page there is now a note. These pictures get throttled and taken down on Douyin. If it happens to yours, it was never your fault.',
                zh: '“保存为图片”页面的按钮下方多了一段话。这些图片在抖音上会被限流和删除。如果你也遇到，错的从来不是你。',
                'zh-TW': '「儲存為圖片」頁面的按鈕下方多了一段話。這些圖片在抖音上會被限流和刪除。如果你也遇到，錯的從來不是你。',
            },
        ],
    },
    {
        date: '2026-12-14',
        lines: [
            {
                en: 'A little pixel snowwoman, with a pink bow and a red scarf, now stands beside the Overview title for the holidays.',
                zh: '概览标题旁多了一个戴粉色蝴蝶结、围红围巾的像素雪人姑娘，陪你过节。',
                'zh-TW': '概覽標題旁多了一個戴粉紅蝴蝶結、圍紅圍巾的像素雪人姑娘，陪你過節。',
            },
            {
                en: 'On the Overview, the "Current estimated level" heading is gone. A small "Est." beside the first reading opens the same explanation, so the numbers sit higher on the screen.',
                zh: '概览页去掉了“当前估算血药浓度”这一行标题，改为第一个读数旁的小字“估算”，点开仍是同样的说明，数字也因此往上挪了一些。',
                'zh-TW': '概覽頁拿掉了「目前估算濃度」這一行標題，改為第一個讀數旁的小字「估算」，點開仍是同樣的說明，數字也因此往上移了一些。',
            },
            {
                en: 'On phones, pages no longer bounce past their top or bottom edge when you scroll.',
                zh: '在手机上滚动时，页面不会再越过顶部或底部回弹。',
                'zh-TW': '在手機上捲動時，頁面不會再越過頂部或底部回彈。',
            },
        ],
    },
    {
        date: '2026-12-13',
        lines: [
            {
                en: 'With a forecast shown on the Overview, the dashed line now uses the clearance fitted from your lab results, also after earlier doses have worn off. With no planned doses it shows how the recorded ones wear off.',
                zh: '概览页显示预测时，虚线现在会沿用根据化验结果拟合出的清除率，之前的剂量消退后也一样。没有计划剂量时，虚线会显示已记录剂量的消退过程。',
                'zh-TW': '總覽頁顯示預測時，虛線現在會沿用根據檢驗結果擬合出的清除率，之前的劑量消退後也一樣。沒有計畫劑量時，虛線會顯示已記錄劑量的消退過程。',
            },
            {
                en: 'Editing only the dose or frequency of a sublingual plan item keeps its custom absorption as it was.',
                zh: '编辑舌下含服计划时，只改剂量或频率不会再改动原来的自定义吸收比例。',
                'zh-TW': '編輯舌下含服計畫時，只改劑量或頻率不會再改動原來的自訂吸收比例。',
            },
            {
                en: 'Merging an older complete backup no longer switches your calibration method or history mode back to the backup’s older settings.',
                zh: '合并较旧的完整备份时，不会再把校准方法和历史模式改回备份里的旧设置。',
                'zh-TW': '合併較舊的完整備份時，不會再把校準方法和歷史模式改回備份裡的舊設定。',
            },
        ],
    },
    {
        date: '2026-12-12',
        lines: [
            {
                en: 'Save as image on the Overview now opens a preview: choose the range and what the image shows, such as the current levels, target range, lab results, doses or forecast, and see it change before you save.',
                zh: '概览页的「保存为图片」现在会先打开预览：可以选择时间范围，以及图片里显示什么，比如当前浓度、目标范围、化验结果、用药记录或预测，保存前就能看到效果。',
                'zh-TW': '總覽頁的「儲存為圖片」現在會先打開預覽：可以選擇時間範圍，以及圖片裡顯示什麼，比如目前濃度、目標範圍、檢驗結果、用藥記錄或預測，儲存前就能看到效果。',
            },
            {
                en: 'The Christmas lights stay still when you change pages, and keep blinking in step instead of starting over.',
                zh: '切换页面时圣诞彩灯不再跟着移动，闪烁也会接着上一页继续，不再从头开始。',
                'zh-TW': '切換頁面時聖誕彩燈不再跟著移動，閃爍也會接著上一頁繼續，不再從頭開始。',
            },
            {
                en: 'The snow in the title bar no longer starts over or slides away when you change pages; it keeps falling where it was.',
                zh: '切换页面时标题栏里的雪花不再重新开始，也不会跟着页面滑走，会接着原来的样子继续飘。',
                'zh-TW': '切換頁面時標題列裡的雪花不再重新開始，也不會跟著頁面滑走，會接著原來的樣子繼續飄。',
            },
            {
                en: 'The Transparency page has been taken down and no longer appears under Settings › About.',
                zh: '透明度页面已下架，设置 › 关于中不再显示。',
                'zh-TW': '透明度頁面已下架，設定 › 關於中不再顯示。',
            },
        ],
    },
    {
        date: '2026-12-07',
        lines: [
            {
                en: 'Signing out asks whether to keep this device’s records, and keeping them is the default.',
                zh: '退出登录时会询问是否保留本机记录，默认保留。',
                'zh-TW': '登出時會詢問是否保留本機記錄，預設保留。',
            },
            {
                en: 'Passkey sign-in now asks the authenticator to verify you with a PIN or biometric, not just a tap.',
                zh: '通行密钥登录现在要求验证器用 PIN 或生物识别确认是你本人，而不只是点一下。',
                'zh-TW': '通行密鑰登入現在要求驗證器用 PIN 或生物辨識確認是你本人，而不只是點一下。',
            },
            {
                en: 'Enabling two-factor authentication on an account that already has a passkey or backup codes now asks for that second factor first.',
                zh: '在已有通行密钥或备用码的账户上启用两步验证时，现在会先要求验证已有的第二因素。',
                'zh-TW': '在已有通行密鑰或備用碼的帳戶上啟用兩步驗證時，現在會先要求驗證既有的第二因素。',
            },
            {
                en: 'A deleted quick dose or supply stays deleted after the next save or cloud merge.',
                zh: '删除的快捷剂量或库存，在下次保存或云合并后仍保持删除。',
                'zh-TW': '刪除的快捷劑量或庫存，在下次儲存或雲端合併後仍保持刪除。',
            },
            {
                en: 'Deleting an account also removes its paired devices, trusted addresses and login-lockout rows.',
                zh: '删除账号时也会清除已配对设备、受信地址和登录锁定记录。',
                'zh-TW': '刪除帳戶時也會清除已配對裝置、受信地址和登入鎖定記錄。',
            },
            {
                en: 'An older unencrypted cloud backup is accepted with a warning and encrypted the next time this device saves.',
                zh: '旧版未加密云备份会被接受并给出提示，此设备下次保存时会改为加密。',
                'zh-TW': '舊版未加密雲端備份會被接受並給出提示，此裝置下次儲存時會改為加密。',
            },
            {
                en: 'After signing in, records this device saved while you were signed out can be imported into your account from the Account page. The signed-out copy stays on the device.',
                zh: '登录之后，可以在“账户”页把这台设备在未登录时保存的记录导入账户，未登录的那份仍留在设备上。',
                'zh-TW': '登入之後，可以在「帳戶」頁把這台裝置在未登入時儲存的記錄匯入帳戶，未登入的那份仍留在裝置上。',
            },
            {
                en: 'The Account page has a Local data diagnostics page that shows what this browser still holds and can download a recovery snapshot. It only reads and changes nothing.',
                zh: '“账户”页多了“本机数据诊断”，可以看到这个浏览器里还存着什么，并下载一份恢复快照。它只读取，不会改动任何东西。',
                'zh-TW': '「帳戶」頁多了「本機資料診斷」，可以看到這個瀏覽器裡還存著什麼，並下載一份復原快照。它只讀取，不會改動任何東西。',
            },
            {
                en: 'Changing your password re-encrypts the cloud backup and live share links with the new password, and tells you if any of them could not be.',
                zh: '修改密码时会用新密码重新加密云备份和实时分享链接，有哪个没能完成会告诉你。',
                'zh-TW': '修改密碼時會用新密碼重新加密雲端備份和即時分享連結，有哪個沒能完成會告訴你。',
            },
            {
                en: 'Uploading, retiring or revoking a key in the F2F keyring, and approving a new hrt-tool device, asks for your password again first, and a two-factor code if that is on.',
                zh: '在 F2F 密钥环里上传、停用或撤销密钥，以及批准新的 hrt-tool 设备时，会先再输入一次密码，开了两步验证的话还要输入验证码。',
                'zh-TW': '在 F2F 金鑰圈裡上傳、停用或撤銷金鑰，以及核准新的 hrt-tool 裝置時，會先再輸入一次密碼，開了兩步驟驗證的話還要輸入驗證碼。',
            },
            {
                en: 'The donation card on the Community funding vote page shows a Monero QR code you can scan with a wallet, and the address in short groups that are easier to check.',
                zh: '“社区资助投票”页的捐赠卡片加了可以用钱包扫描的门罗币二维码，地址也分成短组显示，更容易核对。',
                'zh-TW': '「社群資助投票」頁的捐贈卡片加了可以用錢包掃描的門羅幣 QR 碼，地址也分成短組顯示，更容易核對。',
            },
            {
                en: 'Share links also work in browsers without built-in compression, such as older browsers and some Tor Browser setups.',
                zh: '分享链接在没有内置压缩功能的浏览器里也能用了，比如较旧的浏览器和部分 Tor 浏览器设置。',
                'zh-TW': '分享連結在沒有內建壓縮功能的瀏覽器裡也能用了，例如較舊的瀏覽器和部分 Tor 瀏覽器設定。',
            },
            {
                en: 'The Account, local data diagnostics and import screens are now in Traditional Chinese too.',
                zh: '“账户”里本机数据诊断和导入的界面补上了繁体中文。',
                'zh-TW': '「帳戶」裡本機資料診斷和匯入的介面補上了繁體中文。',
            },
        ],
    },
    {
        date: '2026-12-06',
        lines: [
            {
                en: 'A bicalutamide dose no longer shows an “E2 equivalent” when logged or edited, as cyproterone’s never did: bicalutamide contains no estradiol.',
                zh: '记录或编辑比卡鲁胺时不再显示“等效 E2”换算，和醋酸环丙孕酮一样：比卡鲁胺里没有雌二醇。',
                'zh-TW': '記錄或編輯比卡魯胺時不再顯示「等效 E2」換算，和醋酸環丙孕酮一樣：比卡魯胺裡沒有雌二醇。',
            },
            {
                en: 'With bicalutamide in the medication plan, What-if on the Overview no longer starts from bicalutamide as if it were the estrogen. It starts from the estrogen in the plan instead.',
                zh: '用药方案里有比卡鲁胺时，“概览”里的“方案试算”不会再把比卡鲁胺当成雌激素来作为起点，而是从方案里的雌激素开始。',
                'zh-TW': '用藥方案裡有比卡魯胺時，「總覽」裡的「方案試算」不會再把比卡魯胺當成雌激素來作為起點，而是從方案裡的雌激素開始。',
            },
            {
                en: 'A sublingual drug in the medication plan can have its own hold time in minutes, as a logged dose can.',
                zh: '用药方案里的舌下用药可以自己填写含服的分钟数，和记录用药时一样。',
                'zh-TW': '用藥方案裡的舌下用藥可以自己填寫含服的分鐘數，和記錄用藥時一樣。',
            },
            {
                en: 'Another rhythm in the medication plan can be in half days, such as every 1.5 days for twice every 3 days. The Overview then marks the right days as due.',
                zh: '用药方案的“其他频率”可以填半天了，比如每 1.5 天一次，也就是 3 天 2 次，“概览”会按这个节奏提示哪天该用药。',
                'zh-TW': '用藥方案的「其他頻率」可以填半天了，例如每 1.5 天一次，也就是 3 天 2 次，「總覽」會按這個節奏提示哪天該用藥。',
            },
            {
                en: 'The Overview chart has a Forecast button under its dates, which turns the prediction curve on and off without going to Settings.',
                zh: '“概览”的图表在日期下方多了一个“预测”按钮，可以直接打开或关闭预测曲线，不用再去“设置”里切换。',
                'zh-TW': '「總覽」的圖表在日期下方多了一個「預測」按鈕，可以直接開啟或關閉預測曲線，不用再去「設定」裡切換。',
            },
        ],
    },
    {
        date: '2026-12-04',
        lines: [
            {
                en: 'Save as image on the Overview draws a clearer picture. The picture shows the past 7 days, with the levels expected next drawn dashed, with CPA’s current level beside estradiol’s, doses as small ticks under each chart, and shorter dates. The target range’s name sits beside the chart instead of over the curve.',
                zh: '“概览”里的“保存为图片”画得更清楚了。图片显示过去 7 天，此刻之后预计的浓度用虚线画出，醋酸环丙孕酮的当前浓度和雌二醇并排显示，用药记为每张图下方的小刻度，日期也更简短，“目标范围”几个字挪到了图的右侧，不再压在曲线上。',
                'zh-TW':
                    '「總覽」裡的「儲存為圖片」畫得更清楚了。圖片顯示過去 7 天，此刻之後預計的濃度用虛線畫出，醋酸環丙孕酮的目前濃度和雌二醇並排顯示，用藥記為每張圖下方的小刻度，日期也更簡短，「目標範圍」幾個字挪到了圖的右側，不再壓在曲線上。',
            },
        ],
    },
    {
        date: '2026-12-03',
        lines: [
            {
                en: 'Until 6 January the pixel cats wear Christmas hats with a sprig of holly, and each page’s title bar has a string of pixel lights and a little falling snow. It can be turned off in Settings, General.',
                zh: '到 1 月 6 日为止，像素猫戴上了插着冬青的圣诞帽，每页的标题栏也挂起一串像素彩灯，飘着一点雪。可以在“设置”的“常规设置”里关掉。',
                'zh-TW':
                    '到 1 月 6 日為止，像素貓戴上了插著冬青的聖誕帽，每頁的標題列也掛起一串像素彩燈，飄著一點雪。可以在「設定」的「一般設定」裡關掉。',
            },
            {
                en: 'Buttons, tabs, menus, labels and icons no longer pick up a highlight when pressed long or dragged across, as in an app. What you type, the guides and this log can still be selected and copied.',
                zh: '按钮、标签页、菜单、标签文字和图标在长按或拖过时不会再被选中高亮，用起来更像一个 App。输入框里的内容、指南和这份更新记录仍然可以选中复制。',
                'zh-TW': '按鈕、分頁、選單、標籤文字和圖示在長按或拖過時不會再被選取反白，用起來更像一個 App。輸入框裡的內容、指南和這份更新記錄仍然可以選取複製。',
            },
            {
                en: 'This update log.',
                zh: '这份更新记录。',
                'zh-TW': '這份更新記錄。',
            },
        ],
    },
    {
        date: '2026-12-02',
        lines: [
            {
                en: 'An HRT guide sits in Settings, About, beside Everyday security, in English, Russian and Simplified Chinese.',
                zh: '“设置”的“关于”里新增“HRT 用药指南”，就在“日常操作与安全”旁边，有英文、俄文和简体中文。',
                'zh-TW': '「設定」的「關於」裡新增「HRT 用藥指南」，就在「日常操作與安全」旁邊，有英文、俄文和簡體中文。',
            },
        ],
    },
    {
        date: '2026-12-01',
        lines: [
            {
                en: 'Picking a row in a list closes it, so a choice is one tap, and only one list or date picker is open at a time.',
                zh: '在列表里点一行就会收起，一次点击就能选好；同一时间只会展开一个列表或日期选择器。',
                'zh-TW': '在列表裡點一行就會收起，一次點擊就能選好；同一時間只會展開一個列表或日期選擇器。',
            },
            {
                en: 'With a list open, typing the first letters of an option jumps to it.',
                zh: '列表展开时，输入选项开头的几个字母就会跳到它。',
                'zh-TW': '列表展開時，輸入選項開頭的幾個字母就會跳到它。',
            },
            {
                en: 'Signing out asks first.',
                zh: '退出登录前会先确认一次。',
                'zh-TW': '登出前會先確認一次。',
            },
            {
                en: 'The estradiol route menu no longer offers testosterone’s routes, and nasal, subcutaneous and pellet have names in every language.',
                zh: '雌二醇的给药途径菜单不再出现睾酮的途径，鼻喷、皮下和埋植在每种语言里都有了名字。',
                'zh-TW': '雌二醇的給藥途徑選單不再出現睪固酮的途徑，鼻噴、皮下和埋植在每種語言裡都有了名字。',
            },
        ],
    },
    {
        date: '2026-11-30',
        lines: [
            {
                en: 'The desktop app moves to Tauri 2, closing two security advisories in what it is built on.',
                zh: '桌面版升级到 Tauri 2，修掉了依赖里的两个安全公告。',
                'zh-TW': '桌面版升級到 Tauri 2，修掉了依賴裡的兩個安全公告。',
            },
        ],
    },
    {
        date: '2026-11-25',
        lines: [
            {
                en: 'Installing the app downloads only what it needs to open; each page is kept for offline use the first time it is visited.',
                zh: '安装应用时只下载打开所需的部分，其他页面在第一次打开后才缓存下来供离线使用。',
                'zh-TW': '安裝應用時只下載開啟所需的部分，其他頁面在第一次開啟後才快取下來供離線使用。',
            },
        ],
    },
    {
        date: '2026-11-19',
        lines: [
            {
                en: 'The readings on the Overview roll softly to their new values when they change.',
                zh: '总览上的读数变化时，会轻轻滚动到新的数值。',
                'zh-TW': '總覽上的讀數變化時，會輕輕滾動到新的數值。',
            },
            {
                en: 'The Transparency page lays out properly again and shows registration times correctly.',
                zh: '透明度中心的排版恢复正常，注册时间也显示正确了。',
                'zh-TW': '透明度中心的排版恢復正常，註冊時間也顯示正確了。',
            },
        ],
    },
    {
        date: '2026-11-18',
        lines: [
            {
                en: 'The app opens faster: each page loads when it is first opened.',
                zh: '应用打开更快了：每个页面在第一次打开时才加载。',
                'zh-TW': '應用開啟更快了：每個頁面在第一次開啟時才載入。',
            },
            {
                en: 'Shared links are always encrypted in the browser, and deleting an account that has a second factor asks for it.',
                zh: '分享链接一律在浏览器里加密；删除设置了第二因素的账号时，会要求先验证它。',
                'zh-TW': '分享連結一律在瀏覽器裡加密；刪除設定了第二因素的帳號時，會要求先驗證它。',
            },
        ],
    },
    {
        date: '2026-11-17',
        lines: [
            {
                en: 'Body weight now changes how fast estradiol is cleared, scaled the way it is for other drugs.',
                zh: '体重现在会影响雌二醇的清除速度，按照其他药物通用的方式缩放。',
                'zh-TW': '體重現在會影響雌二醇的清除速度，按照其他藥物通用的方式縮放。',
            },
            {
                en: 'The age adjustment uses age bands and a gradual change through puberty in place of a hard cut-off at 19, and says which band applies.',
                zh: '年龄校正改用年龄段，并在青春期内逐步过渡，不再在 19 岁处一刀切，还会说明用的是哪个年龄段。',
                'zh-TW': '年齡校正改用年齡段，並在青春期內逐步過渡，不再在 19 歲處一刀切，還會說明用的是哪個年齡段。',
            },
        ],
    },
    {
        date: '2026-11-15',
        lines: [
            {
                en: 'Sign-in fields keep their lines when the browser fills them in.',
                zh: '浏览器自动填写后，登录输入框的下划线不会再消失。',
                'zh-TW': '瀏覽器自動填寫後，登入輸入框的底線不會再消失。',
            },
        ],
    },
    {
        date: '2026-11-14',
        lines: [
            {
                en: 'The project can be supported with Monero, and other coins are swapped to it through Trocador. Support this project is in Settings, General.',
                zh: '现在可以用门罗币支持这个项目，其他币种会通过 Trocador 换成门罗币。“支持这个项目”在“设置”的“常规设置”里。',
                'zh-TW': '現在可以用門羅幣支持這個專案，其他幣種會透過 Trocador 換成門羅幣。「支持這個專案」在「設定」的「一般設定」裡。',
            },
            {
                en: 'Everyday security has a new scenario on guilt traps, and how to step out of them instead of proving yourself.',
                zh: '“日常操作与安全”新增一个关于内疚陷阱的情境，讲怎样抽身，而不是去证明自己。',
                'zh-TW': '「日常操作與安全」新增一個關於內疚陷阱的情境，講怎樣抽身，而不是去證明自己。',
            },
        ],
    },
    {
        date: '2026-11-12',
        lines: [
            {
                en: 'Sublingual estradiol peaks sooner and falls faster, as studies measure it: 1 mg now peaks at about 40 minutes instead of an hour.',
                zh: '舌下雌二醇的峰值来得更早、降得更快，与研究测得的一致：1 mg 的峰值现在约在 40 分钟，而不是 1 小时。',
                'zh-TW': '舌下雌二醇的峰值來得更早、降得更快，與研究測得的一致：1 mg 的峰值現在約在 40 分鐘，而不是 1 小時。',
            },
        ],
    },
    {
        date: '2026-11-11',
        lines: [
            {
                en: 'Personal calibration, a new way to fit the model to your own labs, with a guide to how it works.',
                zh: '新增个人校准，用你自己的化验结果拟合模型，并附上一页说明它如何运作的指南。',
                'zh-TW': '新增個人校準，用你自己的化驗結果擬合模型，並附上一頁說明它如何運作的指南。',
            },
            {
                en: 'A lab’s test method is picked from a list.',
                zh: '化验的检测方法改为从列表里选择。',
                'zh-TW': '化驗的檢測方法改為從列表裡選擇。',
            },
            {
                en: 'On a phone the bottom bar slides away while you read down a page and comes back when you scroll up.',
                zh: '在手机上往下阅读时，底部导航栏会滑开，往上滚动时再回来。',
                'zh-TW': '在手機上往下閱讀時，底部導覽列會滑開，往上捲動時再回來。',
            },
            {
                en: 'The calibration method and the age adjustment sync between devices.',
                zh: '校准方法和年龄校正会在设备之间同步。',
                'zh-TW': '校準方法和年齡校正會在裝置之間同步。',
            },
        ],
    },
    {
        date: '2026-11-09',
        lines: [
            {
                en: 'Everyday security is in every language, with more on high-threat situations, body safety, transmasculine people and safer networks.',
                zh: '“日常操作与安全”有了所有语言的版本，并补充了高威胁情境、身体安全、跨性别男性以及更安全网络的内容。',
                'zh-TW': '「日常操作與安全」有了所有語言的版本，並補充了高威脅情境、身體安全、跨性別男性以及更安全網路的內容。',
            },
            {
                en: 'Backups keep working while a server is waiting on an update.',
                zh: '服务器还没更新完时，备份也能照常进行。',
                'zh-TW': '伺服器還沒更新完時，備份也能照常進行。',
            },
        ],
    },
    {
        date: '2026-11-08',
        lines: [
            {
                en: 'The app speaks Russian and Ukrainian.',
                zh: '应用支持俄语和乌克兰语了。',
                'zh-TW': '應用支援俄語和烏克蘭語了。',
            },
            {
                en: 'The model explanation opens inside the app, and its charts glide between steps.',
                zh: '模型说明在应用内打开，图表在各步骤之间平滑过渡。',
                'zh-TW': '模型說明在應用內開啟，圖表在各步驟之間平滑過渡。',
            },
            {
                en: 'On a phone turned sideways or a touch laptop, the readings sit beside the chart.',
                zh: '手机横放或使用触屏笔记本时，读数会显示在图表旁边。',
                'zh-TW': '手機橫放或使用觸控筆電時，讀數會顯示在圖表旁邊。',
            },
            {
                en: 'Wrong numbers in the model demos are fixed.',
                zh: '修正了模型演示里错误的数字。',
                'zh-TW': '修正了模型演示裡錯誤的數字。',
            },
        ],
    },
    {
        date: '2026-11-07',
        lines: [
            {
                en: 'Chemiluminescence can be chosen as a lab’s test method.',
                zh: '化验的检测方法可以选择化学发光法。',
                'zh-TW': '化驗的檢測方法可以選擇化學發光法。',
            },
        ],
    },
    {
        date: '2026-11-06',
        lines: [
            {
                en: 'A browser with JavaScript off, or Tor Browser on its safest setting, is told why the app can’t run.',
                zh: '关闭了 JavaScript 的浏览器，或调到最安全级别的 Tor 浏览器，会看到应用为什么无法运行的说明。',
                'zh-TW': '關閉了 JavaScript 的瀏覽器，或調到最安全等級的 Tor 瀏覽器，會看到應用為什麼無法執行的說明。',
            },
        ],
    },
    {
        date: '2026-11-05',
        lines: [
            {
                en: 'Everyday security and the model pages match the rest of the app, and its Traditional Chinese is complete.',
                zh: '“日常操作与安全”和模型页面的样式与应用其他部分统一了，正体中文版也补全了。',
                'zh-TW': '「日常操作與安全」和模型頁面的樣式與應用其他部分統一了，正體中文版也補全了。',
            },
            {
                en: 'The single dose working is typeset as formulas.',
                zh: '单次剂量的计算过程改用公式排版。',
                'zh-TW': '單次劑量的計算過程改用公式排版。',
            },
            {
                en: 'A switch’s knob stops at the same place at every screen size.',
                zh: '开关的圆钮在任何屏幕尺寸下都停在同一个位置。',
                'zh-TW': '開關的圓鈕在任何螢幕尺寸下都停在同一個位置。',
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
