// dsh-tavern-autoproof v1.50.0 瀏覽器側模組（澄文 · AutoProof：琉璃光學顯微艙 Prism UI + 繁／簡切換 + .epub 零依賴解析 + 日輕角色排行 + 四場景範例萃取）
window.__ModuleLoader__.load({
  id: 'dsh-tavern-autoproof',
  factory: (require) => {
    const React = require('react')
    const rawH = React.createElement

    // ── v1.50 簡繁切換（zh-TW / zh-CN）──
    // 只轉換「介面文字」；改前／改後、範文、專名等使用者資料以 rawText() 或 value 屬性呈現，永不被轉換。
    // 字表與 lib/char-fixes.mjs 的 CHAR_FIXES_T2S_FULL 同源（tests 以單元測試守住一致性）。
    const PREF_LOCALE_KEY = 'dsh-autoproof:locale'
    const T2S_FROM = '㓨㩵䃮䥑䰾䲁䲘䴉丟並亂亙亞佇佔來侖侶俁俔俠俥倀倆倈倉個們倫偉側偵傑傖傘備傭傯傳傴債傷傾僂僅僉僑僕僞僥僨僱價儀儂億儈儉儎儐儔儕儘償優儲儷儺儻儼兇兌兒兗內兩冊冪凍凜凱別刪剄則剎剗剛剝剮剴創劇劉劊劌劍劑勁動務勝勞勢勩勱勳勵勸勻匭匯匱區協卻厙厭厲厴參叄叢吃吒吳吶呂咼員唄問啞啟啢喚喪喬單喲嗆嗇嗊嗎嗚嗩嗶嘆嘍嘓嘔嘖嘗嘜嘮嘯嘰嘵嘸嘽噓噝噠噥噦噯噲噴噸嚀嚇嚌嚕嚦嚨嚲嚳嚴嚶囀囁囂囅囈囉囑囪圇國圍園圓圖埡執堅堊堖堝堯報場塊塋塏塒塗塢塵塹墊墜墮墳墶墾壇壋壎壓壘壙壚壞壟壠壢壩壪壯壺壼壽夠夢夥夾奐奧奩奪奮奼妝姍娛婁婦婭媧媼媽嫋嫗嫵嫺嫿嬀嬃嬈嬋嬌嬙嬡嬤嬪嬰嬸孌孫學孿宮寢實寧審寫寬寵寶將專尋對導尷屆屍屓屜屢層屨屬岡峯峴島峽崍崗崢崬嵐嶁嶄嶇嶔嶗嶠嶢嶧嶨嶮嶸嶺嶼嶽巋巒巔巖巰巹帥師帶幀幃幗幘幟幣幫幬床庫廁廂廄廈廎廚廝廟廠廡廢廣廩廬廳弒弳張強彈彌彎彠彥彲徑從徠徵徹恆恥悅悞悵悶悽惡惱惲惻愛愜愨愴愷愾慄態慍慘慚慟慣慪慫慮慳慶憂憊憐憑憒憖憚憤憫憮憲憶懇應懌懍懟懣懨懲懶懷懸懺懼懾戀戇戔戧戩戰戱戲戶拋挩挾捫掃掄掗掙掛採揀揚換揮揯損搖搗搵搶摑摜摟摯摳摶摻撈撏撐撓撟撣撥撫撲撳撻撾撿擁擄擇擊擋擔據擠擬擯擰擱擲擴擷擺擻擼擾攄攆攏攔攖攙攛攜攝攢攣攤攪攬敓敗敘敵數斂斃斆斕斬斷於時晉晝暈暉暘暢暫暱曄曇曉曖曠曨曬書會朧東柵梔梘條梟梲棄棖棗棟棧棲棶椏楊楓楨業極榪榮榲榿構槍槓槤槧槨槮槳槶槼樁樂樅樓標樞樣樧樳樸樹樺樿橈橋機橢橫檁檉檔檜檟檢檣檮檳檸檻櫃櫓櫚櫛櫝櫞櫟櫥櫧櫨櫪櫫櫬櫱櫳櫸櫻欄權欏欒欖欞欽歐歟歡歲歷歸歿殘殞殤殫殮殯殲殺殼毀毆毿氈氌氣氫氬氳決沒況洶浹涇涗涼淚淥淨淪淵淶淺渙減渢渦測渾湊湞湧湯溝溫溮溳溼滄滅滌滎滬滯滲滷滸滻滾滿漁漊漚漢漣漬漲漵漸漿潁潑潔潙潛潤潯潰潷潿澀澆澇澐澗澠澤澦澩澮澱濁濃濘濚濜濟濤濫濰濱濺濼濾瀂瀅瀆瀉瀋瀏瀕瀘瀝瀟瀠瀦瀧瀨瀲瀾灃灄灑灘灝灣灤灩災為烏烴無煉煒煙煢煥煩煬熅熒熗熱熲熾燁燈燉燒燙燜營燦燭燴燻燼燾爍爐爛爭爺爾牆牘牽犖犛犢犧狀狹狽猙猶猻獁獄獅獎獨獪獫獮獰獲獵獷獸獺獻獼玀現琺琿瑋瑒瑣瑤瑩瑪瑲璉璡璣璦璫環璵璸璽瓊瓏瓔瓚甌甕產畝畢畫異當疇疊痙痾瘂瘋瘍瘓瘞瘡瘧瘮瘲瘻療癆癇癉癘癟癡癢癤癧癩癬癭癮癰癱癲皁皚皰皸皺盜盞盡監盤盧眥睜睞瞘瞞瞶瞼矓矚矯硜硤硨硯碩碭碸確碼磑磚磠磣磧磯磽礄礆礎礙礦礪礫礬礱祕祿禍禎禕禡禪禮禰禱禿秈稅稈稟種稱穌積穎穠穡穢穩窩窪窮窯窵窶窺竄竅竇竈竊競筆筍筧箋箏節範築篋篔篠篤篩篳簀簍簞簡簣簫簹簾籃籌籙籛籜籟籠籤籩籪籬籮籲粵糉糝糞糧糲糴糶糹糾紀紂約紅紆紇紈紉紋納紐紓純紕紖紗紘紙級紛紜紝紡細紱紲紳紵紹紺紼紿絀終組絆絎結絕絛絝絞絡絢給絨絰統絲絳絹綁綃綆綈綌綏經綜綞綠綢綣綬維綯綰綱網綴綸綹綺綻綽綾綿緄緇緊緋緒緓緗緘緙緝緞締緡緣緦編緩緪緬緯緱緲練緶緹縈縉縊縋縐縑縗縛縝縞縟縣縫縭縮縱縲縵縶縷縹總績繃繅繆繒織繕繚繞繡繢繩繪繭繮繯繰繳繹繼繽繾纇纈纊續纏纓纖纘纜罌罰罵罷羅羆羈羋羣羥羨義羶習翬翹翽耬耮聖聞聯聰聲聳聵聶職聹聽聾肅脅脈脛脣脫脹腎腖腡腦腫腳腸膃膕膚膠膩膽膾膿臉臍臏臘臚臠臢臥臨與興舉舊艙艤艦艫艱芻苧茲荊莊莖莢莧華萇萊萬萴萵葉葒葤葦葷蒔蒕蒞蒼蓀蓋蓮蓯蓴蓽蔞蔣蔥蔦蔭蕁蕆蕎蕒蕕蕘蕢蕩蕪蕭蕷薀薈薊薌薔薘薟薦薩薴薺藍藎藝藥藪藶藹藺蘀蘄蘆蘇蘋蘚蘞蘢蘭蘺蘿虆處虛虜號虧虯蛺蛻蜆蝕蝟蝦蝨蝸螄螞螢螻螿蟄蟈蟎蟣蟬蟯蟲蟶蟻蠁蠅蠆蠍蠐蠑蠔蠟蠣蠨蠱蠶蠻衆術衛袞補裝褌褘褲褳褸褻襉襏襖襝襠襤襪襯襲襴見覎規覓視覘覡覥覦親覬覯覲覷覺覽覿觀觴觶觸訁訂訃計訊訌討訐訒訓訕訖記訛訝訟訣訥訩訪設許訴訶診詁詆詎詐詒詔評詖詗詘詛詞詠詡詢詣試詩詫詬詭詮詰話該詳詵詼詿誄誅誆誇認誑誒誕誘誚語誠誡誣誤誥誦誨說誰課誶誹誼誾調諂諄談諉請諍諏諑諒論諗諛諜諝諞諡諢諤諦諧諫諭諱諳諶諷諸諺諼諾謀謁謂謄謅謊謎謐謔謖謗謙講謝謠謨謫謬謳謹謾譁證譎譏譖識譙譚譜譫譯議譴護譸譽譾讀讅變讋讎讒讓讕讖讜讞豈豎豐豔豬豶貓貝貞貟負財貢貧貨販貪貫責貯貰貲貳貴貶買貸貺費貼貽貿賀賁賂賃賄賅資賈賊賑賒賓賕賙賚賜賞賠賡賢賣賤賦賧質賭賴賵賺賻購賽賾贄贅贇贈贊贍贏贐贓贔贖贗贛赬趕趙趨趲跡踐蹌蹕蹠蹣蹤蹺躂躉躊躋躍躑躒躓躕躚躡躥躦躪軀車軋軌軍軑軒軔軛軟軤軫軲軸軹軺軻軼軾較輅輇輈載輊輒輔輕輛輜輝輞輟輥輦輩輪輬輯輳輸輻輾輿轂轄轅轆轉轍轎轔轟轡轢轤辦辭辮辯農逕這連進遊運過達違遙遜遞遠適遲遷選遺遼邁還邇邊邏邐郟郵鄆鄉鄒鄔鄖鄧鄭鄰鄲鄴鄶鄺酇酈醃醜醟醫醬醱釀釁釃釅釋釐釒釓釔釕釗釘釙針釣釤釧釩釵釷釹釺鈀鈁鈃鈄鈈鈉鈍鈐鈑鈒鈔鈕鈞鈣鈥鈦鈧鈮鈰鈳鈴鈷鈸鈹鈺鈽鈾鈿鉀鉅鉈鉉鉋鉍鉑鉕鉗鉚鉛鉞鉢鉤鉦鉬鉭鉶鉸鉺鉻鉿銀銃銅銍銑銓銖銘銚銛銜銠銣銥銦銨銩銪銫銬銱銳銷銻銼鋁鋃鋅鋇鋌鋏鋒鋙鋝鋟鋣鋤鋥鋦鋨鋩鋪鋮鋯鋰鋱鋶鋸鋼錁錄錆錇錈錏錐錒錕錘錙錚錛錟錠錡錢錦錨錩錫錮錯錳錸鍀鍁鍃鍆鍇鍈鍋鍍鍔鍘鍚鍛鍠鍤鍥鍩鍬鍰鍵鍶鍺鎂鎄鎇鎊鎔鎖鎘鎛鎡鎢鎣鎦鎧鎩鎪鎬鎮鎰鎳鎵鎶鎿鏃鏇鏈鏌鏍鏐鏑鏗鏘鏜鏝鏞鏟鏡鏢鏤鏨鏰鏵鏷鏹鏽鐃鐋鐐鐒鐓鐔鐙鐠鐦鐧鐨鐫鐮鐲鐳鐵鐶鐸鐺鐿鑄鑊鑌鑑鑔鑕鑞鑠鑣鑥鑭鑰鑱鑲鑷鑹鑼鑽鑾鑿钁钂長門閂閃閆閈閉開閌閎閏閒間閔閘閡閣閥閨閩閫閬閭閱閶閹閻閼閽閾閿闃闈闊闋闌闍闐闒闓闔闕闖關闞闠闡闢闤闥陘陝陣陰陳陸陽隉隊階隕際隨險隯隱隴隸雋雖雙雛雜雞離難電霢霧霽靂靄靆靈靉靚靜靝靦靨鞏鞝鞽韃韉韋韌韍韓韙韜韝韞韻響頁頂頃項順頇須頊頌頎頏預頑頒頓頗領頜頡頤頦頭頮頰頲頴頷頸頹頻顆題額顎顏顒顓願顙顛類顢顥顧顫顬顯顰顱顳顴風颭颮颯颶颸颺颻颼飀飄飆飈飛飠飢飣飥飩飪飫飭飯飲飴飼飽飾飿餃餄餅餈餉養餌餎餏餑餒餓餕餖餘餚餛餜餞餡館餱餳餶餷餺餼餾餿饁饃饅饈饉饊饋饌饒饗饜饞饢馬馭馮馱馳馴馹駁駐駑駒駔駕駘駙駛駝駟駢駭駰駱駸駿騁騂騅騌騍騎騏騖騙騤騫騭騮騰騶騷騸騾驀驁驂驃驄驅驊驌驍驏驕驗驚驛驟驢驤驥驦驪驫骯髏髒體髕髖鬢鬧鬩鬮鬱鬹魎魘魚魛魢魨魯魴魷魺鮁鮃鮊鮋鮍鮎鮐鮑鮒鮓鮚鮜鮞鮦鮪鮫鮭鮮鮳鮶鮺鯀鯁鯇鯉鯊鯒鯔鯕鯖鯗鯛鯝鯡鯢鯤鯧鯨鯪鯫鯰鯴鯷鯽鯿鰁鰂鰃鰈鰉鰍鰏鰒鰓鰜鰟鰠鰣鰥鰨鰩鰭鰮鰱鰲鰳鰵鰷鰹鰺鰻鰼鰾鱂鱅鱈鱉鱒鱔鱖鱗鱘鱝鱟鱠鱣鱤鱧鱨鱭鱯鱷鱸鱺鳥鳧鳩鳲鳳鳴鳶鴆鴇鴉鴒鴕鴛鴝鴞鴟鴣鴦鴨鴯鴰鴴鴻鴿鵂鵃鵐鵑鵒鵓鵜鵝鵠鵡鵪鵬鵮鵯鵲鵷鵾鶇鶉鶊鶓鶖鶘鶚鶡鶥鶩鶬鶯鶲鶴鶹鶺鶻鶼鷀鷁鷂鷊鷓鷖鷗鷙鷚鷥鷦鷫鷯鷲鷳鷸鷹鷺鷽鸇鸌鸏鸕鸘鸚鸛鸝鸞鹹鹺鹼鹽麗麥麩麴麵黃黌點黨黲黴黶黷黽黿鼂鼉鼴齊齋齎齏齒齔齕齗齙齜齟齠齡齦齧齪齬齲齶齷龍龎龐龔龕龜鿓𣈶𣯶裡裏後隻髮發鬆臺檯準鬥幾係麼線繁'
    const T2S_TO = '刾擜鿎鿏鲃鳚鳤鹮丢并乱亘亚伫占来仑侣俣伣侠伡伥俩俫仓个们伦伟侧侦杰伧伞备佣偬传伛债伤倾偻仅佥侨仆伪侥偾雇价仪侬亿侩俭傤傧俦侪侭偿优储俪傩傥俨凶兑儿兖内两册幂冻凛凯别删刭则刹刬刚剥剐剀创剧刘刽刿剑剂劲动务胜劳势勚劢勋励劝匀匦汇匮区协却厍厌厉厣参叁丛吃咤吴呐吕呙员呗问哑启唡唤丧乔单哟呛啬唝吗呜唢哔叹喽啯呕啧尝唛唠啸叽哓呒啴嘘咝哒哝哕嗳哙喷吨咛吓哜噜呖咙亸喾严嘤啭嗫嚣冁呓啰嘱囱囵国围园圆图垭执坚垩垴埚尧报场块茔垲埘涂坞尘堑垫坠堕坟垯垦坛垱埙压垒圹垆坏垄垅坜坝塆壮壶壸寿够梦伙夹奂奥奁夺奋姹妆姗娱娄妇娅娲媪妈袅妪妩娴婳妫媭娆婵娇嫱嫒嬷嫔婴婶娈孙学孪宫寝实宁审写宽宠宝将专寻对导尴届尸屃屉屡层屦属冈峰岘岛峡崃岗峥岽岚嵝崭岖嵚崂峤峣峄峃崄嵘岭屿岳岿峦巅岩巯卺帅师带帧帏帼帻帜币帮帱床库厕厢厩厦庼厨厮庙厂庑废广廪庐厅弑弪张强弹弥弯彟彦彨径从徕征彻恒耻悦悮怅闷凄恶恼恽恻爱惬悫怆恺忾栗态愠惨惭恸惯怄怂虑悭庆忧惫怜凭愦慭惮愤悯怃宪忆恳应怿懔怼懑恹惩懒怀悬忏惧慑恋戆戋戗戬战戯戏户抛捝挟扪扫抡挜挣挂采拣扬换挥搄损摇捣揾抢掴掼搂挚抠抟掺捞挦撑挠挢掸拨抚扑揿挞挝捡拥掳择击挡担据挤拟摈拧搁掷扩撷摆擞撸扰摅撵拢拦撄搀撺携摄攒挛摊搅揽敚败叙敌数敛毙敩斓斩断于时晋昼晕晖旸畅暂昵晔昙晓暧旷昽晒书会胧东栅栀枧条枭棁弃枨枣栋栈栖梾桠杨枫桢业极杩荣榅桤构枪杠梿椠椁椮桨椢椝桩乐枞楼标枢样榝桪朴树桦椫桡桥机椭横檩柽档桧槚检樯梼槟柠槛柜橹榈栉椟橼栎橱槠栌枥橥榇蘖栊榉樱栏权椤栾榄棂钦欧欤欢岁历归殁残殒殇殚殓殡歼杀壳毁殴毵毡氇气氢氩氲决没况汹浃泾涚凉泪渌净沦渊涞浅涣减沨涡测浑凑浈涌汤沟温浉涢湿沧灭涤荥沪滞渗卤浒浐滚满渔溇沤汉涟渍涨溆渐浆颍泼洁沩潜润浔溃滗涠涩浇涝沄涧渑泽滪泶浍淀浊浓泞溁浕济涛滥潍滨溅泺滤澛滢渎泻渖浏濒泸沥潇潆潴泷濑潋澜沣滠洒滩灏湾滦滟灾为乌烃无炼炜烟茕焕烦炀煴荧炝热颎炽烨灯炖烧烫焖营灿烛烩熏烬焘烁炉烂争爷尔墙牍牵荦牦犊牺状狭狈狰犹狲犸狱狮奖独狯猃狝狞获猎犷兽獭献猕猡现珐珲玮玚琐瑶莹玛玱琏琎玑瑷珰环玙瑸玺琼珑璎瓒瓯瓮产亩毕画异当畴叠痉疴痖疯疡痪瘗疮疟瘆疭瘘疗痨痫瘅疠瘪痴痒疖疬癞癣瘿瘾痈瘫癫皂皑疱皲皱盗盏尽监盘卢眦睁睐眍瞒瞆睑眬瞩矫硁硖砗砚硕砀砜确码硙砖硵碜碛矶硗硚硷础碍矿砺砾矾砻秘禄祸祯祎祃禅礼祢祷秃籼税秆禀种称稣积颖秾穑秽稳窝洼穷窑窎窭窥窜窍窦灶窃竞笔笋笕笺筝节范筑箧筼筿笃筛筚箦篓箪简篑箫筜帘篮筹箓篯箨籁笼签笾簖篱箩吁粤粽糁粪粮粝籴粜纟纠纪纣约红纡纥纨纫纹纳纽纾纯纰纼纱纮纸级纷纭纴纺细绂绁绅纻绍绀绋绐绌终组绊绗结绝绦绔绞络绚给绒绖统丝绛绢绑绡绠绨绤绥经综缍绿绸绻绶维绹绾纲网缀纶绺绮绽绰绫绵绲缁紧绯绪绬缃缄缂缉缎缔缗缘缌编缓縆缅纬缑缈练缏缇萦缙缢缒绉缣缞缚缜缟缛县缝缡缩纵缧缦絷缕缥总绩绷缫缪缯织缮缭绕绣缋绳绘茧缰缳缲缴绎继缤缱颣缬纩续缠缨纤缵缆罂罚骂罢罗罴羁芈群羟羡义膻习翚翘翙耧耢圣闻联聪声耸聩聂职聍听聋肃胁脉胫唇脱胀肾胨脶脑肿脚肠腽腘肤胶腻胆脍脓脸脐膑腊胪脔臜卧临与兴举旧舱舣舰舻艰刍苎兹荆庄茎荚苋华苌莱万荝莴叶荭荮苇荤莳蒀莅苍荪盖莲苁莼荜蒌蒋葱茑荫荨蒇荞荬莸荛蒉荡芜萧蓣蕰荟蓟芗蔷荙莶荐萨苧荠蓝荩艺药薮苈蔼蔺萚蕲芦苏苹藓蔹茏兰蓠萝蔂处虚虏号亏虬蛱蜕蚬蚀猬虾虱蜗蛳蚂萤蝼螀蛰蝈螨虮蝉蛲虫蛏蚁蚃蝇虿蝎蛴蝾蚝蜡蛎蟏蛊蚕蛮众术卫衮补装裈袆裤裢褛亵裥袯袄裣裆褴袜衬袭襕见觃规觅视觇觋觍觎亲觊觏觐觑觉览觌观觞觯触讠订讣计讯讧讨讦讱训讪讫记讹讶讼诀讷讻访设许诉诃诊诂诋讵诈诒诏评诐诇诎诅词咏诩询诣试诗诧诟诡诠诘话该详诜诙诖诔诛诓夸认诳诶诞诱诮语诚诫诬误诰诵诲说谁课谇诽谊訚调谄谆谈诿请诤诹诼谅论谂谀谍谞谝谥诨谔谛谐谏谕讳谙谌讽诸谚谖诺谋谒谓誊诌谎谜谧谑谡谤谦讲谢谣谟谪谬讴谨谩哗证谲讥谮识谯谭谱谵译议谴护诪誉谫读谉变詟雠谗让谰谶谠谳岂竖丰艳猪豮猫贝贞贠负财贡贫货贩贪贯责贮贳赀贰贵贬买贷贶费贴贻贸贺贲赂赁贿赅资贾贼赈赊宾赇赒赉赐赏赔赓贤卖贱赋赕质赌赖赗赚赙购赛赜贽赘赟赠赞赡赢赆赃赑赎赝赣赪赶赵趋趱迹践跄跸跖蹒踪跷跶趸踌跻跃踯跞踬蹰跹蹑蹿躜躏躯车轧轨军轪轩轫轭软轷轸轱轴轵轺轲轶轼较辂辁辀载轾辄辅轻辆辎辉辋辍辊辇辈轮辌辑辏输辐辗舆毂辖辕辘转辙轿辚轰辔轹轳办辞辫辩农迳这连进游运过达违遥逊递远适迟迁选遗辽迈还迩边逻逦郏邮郓乡邹邬郧邓郑邻郸邺郐邝酂郦腌丑蒏医酱酦酿衅酾酽释厘钅钆钇钌钊钉钋针钓钐钏钒钗钍钕钎钯钫钘钭钚钠钝钤钣钑钞钮钧钙钬钛钪铌铈钶铃钴钹铍钰钸铀钿钾钜铊铉铇铋铂钷钳铆铅钺钵钩钲钼钽铏铰铒铬铪银铳铜铚铣铨铢铭铫铦衔铑铷铱铟铵铥铕铯铐铞锐销锑锉铝锒锌钡铤铗锋铻锊锓铘锄锃锔锇铓铺铖锆锂铽锍锯钢锞录锖锫锩铔锥锕锟锤锱铮锛锬锭锜钱锦锚锠锡锢错锰铼锝锨锪钔锴锳锅镀锷铡钖锻锽锸锲锘锹锾键锶锗镁锿镅镑镕锁镉镈镃钨蓥镏铠铩锼镐镇镒镍镓鿔镎镞镟链镆镙镠镝铿锵镗镘镛铲镜镖镂錾镚铧镤镪锈铙铴镣铹镦镡镫镨锎锏镄镌镰镯镭铁镮铎铛镱铸镬镔鉴镲锧镴铄镳镥镧钥镵镶镊镩锣钻銮凿镢镋长门闩闪闫闬闭开闶闳闰闲间闵闸阂阁阀闺闽阃阆闾阅阊阉阎阏阍阈阌阒闱阔阕阑阇阗阘闿阖阙闯关阚阓阐辟阛闼陉陕阵阴陈陆阳陧队阶陨际随险陦隐陇隶隽虽双雏杂鸡离难电霡雾霁雳霭叇灵叆靓静靔腼靥巩绱鞒鞑鞯韦韧韨韩韪韬鞲韫韵响页顶顷项顺顸须顼颂颀颃预顽颁顿颇领颌颉颐颏头颒颊颋颕颔颈颓频颗题额颚颜颙颛愿颡颠类颟颢顾颤颥显颦颅颞颧风飐飑飒飓飔飏飖飕飗飘飙飚飞饣饥饤饦饨饪饫饬饭饮饴饲饱饰饳饺饸饼糍饷养饵饹饻饽馁饿馂饾馀肴馄馃饯馅馆糇饧馉馇馎饩馏馊馌馍馒馐馑馓馈馔饶飨餍馋馕马驭冯驮驰驯驲驳驻驽驹驵驾骀驸驶驼驷骈骇骃骆骎骏骋骍骓骔骒骑骐骛骗骙骞骘骝腾驺骚骟骡蓦骜骖骠骢驱骅骕骁骣骄验惊驿骤驴骧骥骦骊骉肮髅脏体髌髋鬓闹阋阄郁鬶魉魇鱼鱽鱾鲀鲁鲂鱿鲄鲅鲆鲌鲉鲏鲇鲐鲍鲋鲊鲒鲘鲕鲖鲔鲛鲑鲜鲓鲪鲝鲧鲠鲩鲤鲨鲬鲻鲯鲭鲞鲷鲴鲱鲵鲲鲳鲸鲮鲰鲶鲺鳀鲫鳊鳈鲗鳂鲽鳇鳅鲾鳆鳃鳒鳑鳋鲥鳏鳎鳐鳍鳁鲢鳌鳓鳘鲦鲣鲹鳗鳛鳔鳉鳙鳕鳖鳟鳝鳜鳞鲟鲼鲎鲙鳣鳡鳢鲿鲚鳠鳄鲈鲡鸟凫鸠鸤凤鸣鸢鸩鸨鸦鸰鸵鸳鸲鸮鸱鸪鸯鸭鸸鸹鸻鸿鸽鸺鸼鹀鹃鹆鹁鹈鹅鹄鹉鹌鹏鹐鹎鹊鹓鹍鸫鹑鹒鹋鹙鹕鹗鹖鹛鹜鸧莺鹟鹤鹠鹡鹘鹣鹚鹢鹞鹝鹧鹥鸥鸷鹨鸶鹪鹔鹩鹫鹇鹬鹰鹭鸴鹯鹱鹲鸬鹴鹦鹳鹂鸾咸鹾碱盐丽麦麸麹面黄黉点党黪霉黡黩黾鼋鼌鼍鼹齐斋赍齑齿龀龁龂龅龇龃龆龄龈啮龊龉龋腭龌龙厐庞龚龛龟鿒暅毶里里后只发发松台台准斗几系么线繁'
    const T2S_EXTRA_UI = { 乾: '干', 幹: '干', 著: '着', 製: '制', 衝: '冲', 曆: '历', 迴: '回' }
    const T2S_MAP = (() => {
      const map = new Map()
      const from = Array.from(T2S_FROM)
      const to = Array.from(T2S_TO)
      for (let i = 0; i < from.length; i++) map.set(from[i], to[i])
      for (const k of Object.keys(T2S_EXTRA_UI)) if (!map.has(k)) map.set(k, T2S_EXTRA_UI[k])
      return map
    })()
    // 大陸慣用詞（先於逐字轉換；較長詞優先）
    const UI_PHRASES_T2S = [
      ['設定集', '设定集'], ['設定科普', '设定科普'], ['原作設定', '原作设定'], ['人物設定', '人物设定'], ['世界設定', '世界设定'],
      ['設定', '设置'], ['預設', '默认'], ['載入', '加载'], ['儲存', '保存'], ['匯出', '导出'], ['匯入', '导入'],
      ['檔案', '文件'], ['視窗', '窗口'], ['介面', '界面'], ['資訊', '信息'], ['資料', '数据'], ['軟體', '软件'],
      ['程式碼', '代码'], ['程式', '程序'], ['重新整理', '刷新'], ['全域', '全局'], ['最佳化', '优化'],
      ['預覽', '预览'], ['網路', '网络'], ['記憶體', '内存'], ['乾淨', '干净'],
    ].sort((a, b) => b[0].length - a[0].length)

    function toSimplified(input) {
      let s = String(input == null ? '' : input)
      if (!s) return s
      for (let i = 0; i < UI_PHRASES_T2S.length; i++) {
        const pair = UI_PHRASES_T2S[i]
        if (s.indexOf(pair[0]) >= 0) s = s.split(pair[0]).join(pair[1])
      }
      let out = ''
      for (const ch of s) out += T2S_MAP.get(ch) || ch
      return out
    }

    function readLocalePref() {
      try {
        if (typeof localStorage !== 'undefined' && typeof localStorage.getItem === 'function') {
          const v = localStorage.getItem(PREF_LOCALE_KEY)
          if (v === 'zh-CN' || v === 'zh-TW') return v
        }
      } catch {}
      return 'zh-TW'
    }

    let activeLocale = readLocalePref()
    const localeListeners = new Set()
    const getLocale = () => activeLocale
    function setLocale(next) {
      if ((next !== 'zh-TW' && next !== 'zh-CN') || next === activeLocale) return
      activeLocale = next
      try {
        if (typeof localStorage !== 'undefined' && typeof localStorage.setItem === 'function') localStorage.setItem(PREF_LOCALE_KEY, next)
      } catch {}
      for (const fn of Array.from(localeListeners)) {
        try { fn() } catch {}
      }
    }
    function useLocale() {
      const [, bump] = React.useState(0)
      React.useEffect(() => {
        const fn = () => bump((n) => n + 1)
        localeListeners.add(fn)
        return () => { localeListeners.delete(fn) }
      }, [])
      return activeLocale
    }
    const tl = (s) => (activeLocale === 'zh-CN' ? toSimplified(s) : s)

    // ── v1.50.1 亮暗色切換（light / dark，未手動設定時跟隨酒館 body[data-ds-dark-theme]）──
    const PREF_THEME_KEY = 'dsh-autoproof:theme'
    function readThemePref() {
      try {
        if (typeof localStorage !== 'undefined' && typeof localStorage.getItem === 'function') {
          const v = localStorage.getItem(PREF_THEME_KEY)
          if (v === 'light' || v === 'dark') return v
        }
      } catch {}
      return 'auto'
    }
    function resolveTheme(pref = activeThemePref) {
      if (pref === 'light' || pref === 'dark') return pref
      try {
        if (typeof document !== 'undefined' && document.body && typeof document.body.hasAttribute === 'function') {
          return document.body.hasAttribute('data-ds-dark-theme') ? 'dark' : 'light'
        }
      } catch {}
      return 'light'
    }
    let activeThemePref = readThemePref()
    const themeListeners = new Set()
    const getThemePref = () => activeThemePref
    const getTheme = () => resolveTheme(activeThemePref)
    function setTheme(next) {
      if (next !== 'light' && next !== 'dark' && next !== 'auto') return
      activeThemePref = next
      try {
        if (typeof localStorage !== 'undefined' && typeof localStorage.setItem === 'function') {
          if (next === 'auto' && typeof localStorage.removeItem === 'function') localStorage.removeItem(PREF_THEME_KEY)
          else localStorage.setItem(PREF_THEME_KEY, next)
        }
      } catch {}
      for (const fn of Array.from(themeListeners)) {
        try { fn() } catch {}
      }
    }
    function useTheme() {
      const [, bump] = React.useState(0)
      React.useEffect(() => {
        const fn = () => bump((n) => n + 1)
        themeListeners.add(fn)
        return () => { themeListeners.delete(fn) }
      }, [])
      return getTheme()
    }

    const LOCALIZED_PROPS = ['title', 'placeholder', 'aria-label', 'label']
    function localizeNode(node) {
      if (typeof node === 'string') return toSimplified(node)
      if (Array.isArray(node)) return node.map(localizeNode)
      return node
    }
    // 所有 UI 元素皆經此建立：zh-CN 時自動轉換字串子節點與 title／placeholder／aria-label
    function h(type, props, ...children) {
      if (activeLocale !== 'zh-CN' || (props && props['data-ap-raw'])) return rawH(type, props, ...children)
      let nextProps = props
      if (props && typeof props === 'object') {
        for (const k of LOCALIZED_PROPS) {
          if (typeof props[k] === 'string') {
            if (nextProps === props) nextProps = Object.assign({}, props)
            nextProps[k] = toSimplified(props[k])
          }
        }
      }
      return rawH(type, nextProps, ...children.map(localizeNode))
    }
    // 使用者資料（改動對比、範文、專名對照…）：不轉換
    const rawText = (s) => rawH('span', { 'data-ap-raw': 1 }, s)


    // ── v1.50 琉璃光學顯微艙（Prism）視覺系統：磨砂玻璃 · Bento 雙欄 · 膠囊分頁 · 雙色光暈 · 游標聚光 · 點擊波紋 ──
    const STYLE_VER = '1.50.2-prism'
    const AUTOPROOF_CSS = `
        @keyframes apf-spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
        @keyframes apf-spin-rev { from { transform: rotate(360deg); } to { transform: rotate(0deg); } }
        @keyframes apf-fade-in { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes apf-sheen { from { transform: translateX(-130%) skewX(-18deg); } to { transform: translateX(260%) skewX(-18deg); } }
        @keyframes apf-drift { 0% { transform: translate3d(-1.5%, -1%, 0) scale(1); } 100% { transform: translate3d(1.5%, 1.2%, 0) scale(1.04); } }
        @keyframes apf-silk { from { stroke-dashoffset: 0; } to { stroke-dashoffset: -120; } }
        @keyframes apf-node { 0%, 100% { opacity: 0.45; transform: scale(1); } 50% { opacity: 0.95; transform: scale(1.3); } }
        @keyframes apf-breathe { 0%, 100% { transform: scale(0.95); opacity: 0.82; } 50% { transform: scale(1.06); opacity: 1; } }
        @keyframes apf-beam { 0% { transform: translateX(-110%); } 100% { transform: translateX(230%); } }
        @keyframes apf-halo { 0% { box-shadow: 0 0 0 0 color-mix(in srgb, var(--ap-accent) 60%, transparent); } 75% { box-shadow: 0 0 0 7px transparent; } 100% { box-shadow: 0 0 0 0 transparent; } }
        @keyframes apf-ripple { 0% { transform: scale(0); opacity: 0.5; } 100% { transform: scale(4.2); opacity: 0; } }

        .apf-modal {
          --ap-solid: #EEF3FB;
          --ap-bg: rgba(236, 243, 252, 0.88);
          --ap-surface: rgba(255, 255, 255, 0.70);
          --ap-panel: rgba(224, 235, 249, 0.62);
          --ap-panel-soft: rgba(208, 223, 243, 0.55);
          --ap-ink: #141C2B;
          --ap-text: #141C2B;
          --ap-muted: #4A5B76;
          --ap-accent: #1868CE;
          --ap-accent-ink: #FFFFFF;
          --ap-secondary: #0F8B8D;
          --ap-accent-soft: rgba(24, 104, 206, 0.11);
          --ap-accent-border: rgba(24, 104, 206, 0.38);
          --ap-border: rgba(20, 34, 60, 0.13);
          --ap-good: #0A8A63;
          --ap-good-soft: color-mix(in srgb, #0A8A63 12%, transparent);
          --ap-good-border: color-mix(in srgb, #0A8A63 38%, transparent);
          --ap-warn: #A85F0B;
          --ap-warn-soft: color-mix(in srgb, #D98A1D 14%, transparent);
          --ap-warn-border: color-mix(in srgb, #D98A1D 44%, transparent);
          --ap-bad: #C2345B;
          --ap-bad-soft: color-mix(in srgb, #C2345B 11%, transparent);
          --ap-bad-border: color-mix(in srgb, #C2345B 38%, transparent);
          --ap-radius: 22px;
          --ap-radius-md: 16px;
          --ap-radius-sm: 12px;
          --ap-font: system-ui, -apple-system, "PingFang TC", "PingFang SC", "Microsoft JhengHei", "Microsoft YaHei", "Noto Sans CJK TC", "Noto Sans CJK SC", sans-serif;
          --ap-display-font: var(--ap-font);
          --ap-shadow: 0 28px 64px -22px rgba(24, 52, 96, 0.34), inset 0 1px 0 rgba(255, 255, 255, 0.92);
          position: relative;
          isolation: isolate;
          display: block;
          box-sizing: border-box;
          overflow: hidden;
          font-family: var(--ap-font);
          font-size: 13px;
          line-height: 1.55;
          color: var(--ap-ink);
          background: var(--ap-bg);
          border: 1px solid var(--ap-border);
          border-radius: var(--ap-radius);
          box-shadow: var(--ap-shadow);
          backdrop-filter: blur(22px) saturate(150%);
          -webkit-backdrop-filter: blur(22px) saturate(150%);
          animation: apf-fade-in 0.26s cubic-bezier(0.16, 1, 0.3, 1) both;
        }
        body[data-ds-dark-theme] .apf-modal:not([data-ap-theme="light"]),
        .apf-modal[data-ap-theme="dark"] {
          --ap-solid: #0F1726;
          --ap-bg: rgba(12, 19, 33, 0.90);
          --ap-surface: rgba(24, 35, 56, 0.62);
          --ap-panel: rgba(15, 23, 39, 0.58);
          --ap-panel-soft: rgba(44, 60, 90, 0.50);
          --ap-ink: #EEF4FF;
          --ap-text: #EEF4FF;
          --ap-muted: #98AAC7;
          --ap-accent: #56C2FF;
          --ap-accent-ink: #06121F;
          --ap-secondary: #46E0B8;
          --ap-accent-soft: rgba(86, 194, 255, 0.14);
          --ap-accent-border: rgba(86, 194, 255, 0.42);
          --ap-border: rgba(255, 255, 255, 0.12);
          --ap-good: #46E0B8;
          --ap-good-soft: color-mix(in srgb, #46E0B8 13%, transparent);
          --ap-good-border: color-mix(in srgb, #46E0B8 38%, transparent);
          --ap-warn: #F7B955;
          --ap-warn-soft: color-mix(in srgb, #F7B955 14%, transparent);
          --ap-warn-border: color-mix(in srgb, #F7B955 42%, transparent);
          --ap-bad: #F47295;
          --ap-bad-soft: color-mix(in srgb, #F47295 14%, transparent);
          --ap-bad-border: color-mix(in srgb, #F47295 40%, transparent);
          --ap-shadow: 0 32px 72px -20px rgba(0, 0, 0, 0.78), inset 0 1px 0 rgba(255, 255, 255, 0.14);
        }
        .apf-modal * { box-sizing: border-box; }
        .apf-modal::before {
          content: "";
          position: absolute;
          inset: 0 0 auto 0;
          height: 1.5px;
          z-index: 3;
          pointer-events: none;
          background: linear-gradient(90deg, transparent, var(--ap-accent), var(--ap-secondary), transparent);
        }
        .apf-modal > *:not(.apf-bg) { position: relative; z-index: 1; }
        .apf-modal.apf-modal-flex {
          display: flex !important;
          flex-direction: column !important;
          align-items: stretch !important;
          justify-content: flex-start !important;
        }
        .apf-modal .apf-modal-inner {
          display: flex !important;
          flex-direction: column !important;
          align-items: stretch !important;
          justify-content: flex-start !important;
          width: 100% !important;
          min-width: 0 !important;
          min-height: 0 !important;
          flex: 1 1 auto !important;
          overflow: hidden;
        }
        .apf-modal-scroll {
          flex: 1 1 auto !important;
          width: 100% !important;
          min-width: 0 !important;
          min-height: 0 !important;
          overflow-y: auto !important;
          overflow-x: hidden;
          padding-right: 2px;
          -webkit-overflow-scrolling: touch;
          overscroll-behavior: contain;
        }
        .apf-scroll {
          -webkit-overflow-scrolling: touch;
          overscroll-behavior: contain;
        }

        /* Atmosphere: dual-hue aura + orbit rings + cursor spotlight */
        .apf-modal > .apf-bg { position: absolute; inset: 0; z-index: 0; overflow: hidden; pointer-events: none; }
        .apf-bg::before {
          content: "";
          position: absolute;
          inset: -8%;
          background:
            radial-gradient(55% 48% at 10% 10%, color-mix(in srgb, var(--ap-accent) 17%, transparent), transparent 72%),
            radial-gradient(52% 48% at 92% 90%, color-mix(in srgb, var(--ap-secondary) 15%, transparent), transparent 72%);
          animation: apf-drift 16s ease-in-out infinite alternate;
          will-change: transform;
        }
        .apf-bg::after {
          content: "";
          position: absolute;
          inset: 0;
          background: radial-gradient(260px circle at var(--lx, 50%) var(--ly, 16%), color-mix(in srgb, var(--ap-accent) 15%, transparent), transparent 72%);
        }
        .apf-orbits { position: absolute; inset: 0; width: 100%; height: 100%; opacity: 0.26; z-index: 1; }
        .apf-orbit-spin { transform-box: fill-box; transform-origin: center; animation: apf-spin 64s linear infinite; }
        .apf-orbit-rev { transform-box: fill-box; transform-origin: center; animation: apf-spin-rev 78s linear infinite; }
        .apf-silk { animation: apf-silk 9s linear infinite; }
        .apf-node { transform-box: fill-box; transform-origin: center; animation: apf-node 4.2s ease-in-out infinite; }

        /* Header */
        .apf-head {
          display: flex;
          flex: none !important;
          width: 100% !important;
          min-width: 0;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
          flex-wrap: wrap;
          padding-bottom: 12px;
          margin-bottom: 12px;
          border-bottom: 1px solid var(--ap-border);
        }
        .apf-head-brand { display: flex; align-items: center; gap: 11px; min-width: 0; }
        .apf-head-actions { display: flex; align-items: center; gap: 8px; flex: none; }
        .apf-logo {
          display: flex;
          align-items: center;
          justify-content: center;
          flex: none;
          border-radius: 32%;
          color: var(--ap-accent-ink);
          background: linear-gradient(135deg, var(--ap-accent), var(--ap-secondary));
          box-shadow: 0 8px 18px -8px color-mix(in srgb, var(--ap-accent) 70%, transparent);
        }
        .apf-modal .apf-title {
          margin: 0;
          font-family: var(--ap-display-font);
          font-size: 15px;
          font-weight: 750;
          line-height: 1.35;
          color: var(--ap-ink);
        }
        .apf-modal .apf-sub { font-size: 11px; color: var(--ap-muted); margin-top: 2px; }

        /* Locale switch (繁 / 简) */
        .apf-locale-switch {
          display: inline-flex;
          gap: 2px;
          padding: 2px;
          border-radius: 999px;
          border: 1px solid var(--ap-border);
          background: var(--ap-panel);
        }
        .apf-locale-btn {
          position: relative;
          overflow: hidden;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 4px;
          min-width: 32px;
          padding: 3px 10px;
          border: none;
          border-radius: 999px;
          background: transparent;
          color: var(--ap-muted);
          font: inherit;
          font-size: 12px;
          font-weight: 750;
          cursor: pointer;
          transition: background-color 0.2s ease, color 0.2s ease, transform 0.2s ease;
        }
        .apf-locale-btn:hover { color: var(--ap-ink); }
        .apf-locale-btn.is-active {
          color: var(--ap-accent-ink);
          background: linear-gradient(125deg, var(--ap-accent), var(--ap-secondary));
          box-shadow: 0 4px 12px -4px color-mix(in srgb, var(--ap-accent) 60%, transparent);
        }

        /* Buttons */
        .apf-modal .apf-btn {
          position: relative;
          overflow: hidden;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 5px;
          padding: 6px 13px;
          border-radius: 999px;
          border: 1px solid var(--ap-border);
          background: var(--ap-surface);
          color: var(--ap-ink);
          font-size: 12px;
          font-weight: 650;
          font-family: inherit;
          cursor: pointer;
          white-space: nowrap;
          transition: transform 0.16s ease, filter 0.16s ease, background-color 0.18s ease, border-color 0.18s ease, box-shadow 0.18s ease;
        }
        .apf-modal .apf-btn:hover:not(:disabled) { transform: translateY(-1px); border-color: var(--ap-accent-border); filter: brightness(1.05); }
        .apf-modal .apf-btn:active:not(:disabled) { transform: translateY(0) scale(0.985); }
        .apf-modal .apf-btn:disabled { opacity: 0.6; cursor: wait; }
        .apf-modal .apf-btn-sm { padding: 3px 10px; font-size: 11.5px; }
        .apf-modal .apf-btn-icon { padding: 5px 8px; border-color: transparent; background: transparent; color: var(--ap-muted); }
        .apf-modal .apf-btn-primary {
          background: linear-gradient(120deg, var(--ap-accent), var(--ap-secondary)) !important;
          border-color: transparent !important;
          color: var(--ap-accent-ink) !important;
          box-shadow: 0 8px 20px -8px color-mix(in srgb, var(--ap-accent) 70%, transparent);
        }
        .apf-modal .apf-btn-primary::after {
          content: "";
          position: absolute;
          inset: 0;
          width: 45%;
          background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.34), transparent);
          transform: translateX(-140%) skewX(-18deg);
          pointer-events: none;
        }
        .apf-modal .apf-btn-primary:hover:not(:disabled)::after { animation: apf-sheen 0.65s ease; }

        /* Presets + tab dock */
        .apf-presets { display: flex; flex: none !important; width: 100% !important; min-width: 0; align-items: center; flex-wrap: wrap; gap: 6px; margin-bottom: 10px; }
        .apf-preset-lbl { font-size: 11px; font-weight: 700; color: var(--ap-muted); margin-right: 2px; }
        .apf-modal .apf-tab-bar {
          display: flex;
          flex: none !important;
          width: 100% !important;
          min-width: 0;
          flex-wrap: wrap;
          gap: 4px;
          padding: 4px;
          margin-bottom: 12px;
          border-radius: 22px;
          background: var(--ap-panel);
          border: 1px solid var(--ap-border);
          box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.2);
        }
        .apf-modal .apf-tab {
          position: relative;
          overflow: hidden;
          flex: 1 1 auto;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 6px;
          padding: 7px 12px;
          border: none;
          border-radius: 999px;
          background: transparent;
          color: var(--ap-muted);
          font-size: 12px;
          font-weight: 650;
          font-family: inherit;
          cursor: pointer;
          white-space: nowrap;
          transition: background-color 0.2s ease, color 0.2s ease, box-shadow 0.2s ease;
        }
        .apf-modal .apf-tab:hover { color: var(--ap-ink); }
        .apf-modal .apf-tab.is-active {
          color: var(--ap-accent-ink);
          background: linear-gradient(125deg, var(--ap-accent), var(--ap-secondary));
          box-shadow: 0 6px 16px -6px color-mix(in srgb, var(--ap-accent) 65%, transparent);
        }
        .apf-tab-cnt {
          font-size: 10px;
          font-weight: 750;
          padding: 0 6px;
          border-radius: 999px;
          line-height: 1.5;
          background: color-mix(in srgb, currentColor 16%, transparent);
          font-variant-numeric: tabular-nums;
        }

        /* Bento fields */
        .apf-fields { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
        @media (max-width: 640px) { .apf-fields { grid-template-columns: 1fr; } }
        .apf-modal .apf-field {
          padding: 10px 12px;
          margin: 0;
          border-radius: var(--ap-radius-md);
          background: var(--ap-surface);
          border: 1px solid var(--ap-border);
          box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.2);
          backdrop-filter: blur(10px);
          -webkit-backdrop-filter: blur(10px);
          transition: border-color 0.18s ease;
        }
        .apf-modal .apf-field:hover { border-color: var(--ap-accent-border); }
        .apf-modal .apf-field.is-wide { grid-column: 1 / -1; }
        .apf-modal .apf-switch {
          position: relative;
          width: 44px;
          height: 24px;
          flex-shrink: 0;
          padding: 0;
          border-radius: 999px;
          border: 1px solid var(--ap-border);
          background: var(--ap-panel-soft);
          cursor: pointer;
          transition: background 0.22s ease, border-color 0.22s ease, box-shadow 0.22s ease;
        }
        .apf-modal .apf-switch[data-on="true"] {
          background: linear-gradient(90deg, var(--ap-accent), var(--ap-secondary));
          border-color: transparent;
          box-shadow: 0 0 12px color-mix(in srgb, var(--ap-accent) 45%, transparent);
        }
        .apf-modal .apf-switch-thumb {
          position: absolute;
          top: 2px;
          left: 2px;
          width: 18px;
          height: 18px;
          border-radius: 999px;
          background: var(--ap-ink);
          box-shadow: 0 1px 4px rgba(0, 0, 0, 0.28);
          transition: transform 0.24s cubic-bezier(0.34, 1.4, 0.64, 1), background 0.2s ease;
        }
        .apf-modal .apf-switch[data-on="true"] .apf-switch-thumb {
          transform: translateX(20px);
          background: #FFFFFF;
          box-shadow: 0 0 6px rgba(255, 255, 255, 0.85);
        }
        .apf-modal .apf-input,
        .apf-modal .apf-select,
        .apf-modal .apf-textarea {
          border-radius: var(--ap-radius-sm);
          border: 1px solid var(--ap-border);
          background: var(--ap-panel-soft);
          color: var(--ap-ink);
          font-size: 12px;
          font-family: inherit;
          outline: none;
          transition: border-color 0.16s ease, box-shadow 0.16s ease;
        }
        .apf-modal .apf-select option { background: var(--ap-solid); color: var(--ap-ink); }
        .apf-modal .apf-input:focus,
        .apf-modal .apf-select:focus,
        .apf-modal .apf-textarea:focus {
          border-color: var(--ap-accent);
          box-shadow: 0 0 0 3px color-mix(in srgb, var(--ap-accent) 18%, transparent);
        }
        .apf-modal .apf-help-box {
          margin-top: 8px;
          padding: 8px 10px;
          border-radius: var(--ap-radius-sm);
          background: var(--ap-accent-soft);
          border: 1px solid var(--ap-accent-border);
          color: var(--ap-ink);
          font-size: 12px;
          line-height: 1.55;
          white-space: pre-line;
          animation: apf-fade-in 0.18s ease-out both;
        }
        .apf-modal .apf-pill {
          display: inline-flex;
          align-items: center;
          padding: 1px 8px;
          border-radius: 999px;
          border: 1px solid var(--ap-border);
          font-size: 10.5px;
          font-weight: 700;
        }
        .apf-modal details { border-radius: var(--ap-radius-md) !important; }
        .apf-modal details > summary { user-select: none; }

        /* Footer + scroll */
        .apf-modal .apf-foot {
          display: flex;
          flex: none !important;
          width: 100% !important;
          min-width: 0;
          flex-wrap: wrap;
          gap: 8px;
          align-items: center;
          justify-content: space-between;
          margin-top: 12px;
          padding-top: 12px;
          border-top: 1px solid var(--ap-border);
        }
        .apf-modal .apf-scroll::-webkit-scrollbar,
        .apf-modal .apf-modal-scroll::-webkit-scrollbar { width: 6px; height: 6px; }
        .apf-modal .apf-scroll::-webkit-scrollbar-track,
        .apf-modal .apf-modal-scroll::-webkit-scrollbar-track { background: transparent; }
        .apf-modal .apf-scroll::-webkit-scrollbar-thumb,
        .apf-modal .apf-modal-scroll::-webkit-scrollbar-thumb {
          background: color-mix(in srgb, var(--ap-muted) 38%, transparent);
          border-radius: 999px;
        }

        /* Report */
        .apf-modal .apf-hero {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          width: 100%;
          height: auto;
          aspect-ratio: auto;
          min-height: 0;
          padding: 12px 14px;
          margin-bottom: 10px;
          border-radius: var(--ap-radius-md);
          background: var(--ap-surface);
          border: 1px solid var(--ap-border);
          box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.2);
        }
        .apf-kpis { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 8px; margin-bottom: 10px; }
        @media (max-width: 560px) { .apf-kpis { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
        .apf-modal .apf-kpi {
          padding: 8px 11px;
          border-radius: var(--ap-radius-sm);
          background: var(--ap-surface);
          border: 1px solid var(--ap-border);
        }
        .apf-kpi-k { font-size: 10.5px; font-weight: 650; color: var(--ap-muted); }
        .apf-kpi-v { margin-top: 1px; font-size: 16px; font-weight: 800; font-variant-numeric: tabular-nums; color: var(--ap-ink); }
        .apf-kpi-s { margin-top: 1px; font-size: 10.5px; color: var(--ap-muted); }
        .apf-modal .apf-dec-card {
          margin-bottom: 10px;
          padding: 11px 13px;
          border-radius: var(--ap-radius-md);
          background: var(--ap-surface);
          border: 1px solid var(--ap-border);
          border-left: 3px solid var(--ap-accent);
        }
        .apf-dec-head {
          display: flex;
          align-items: center;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 6px;
          margin-bottom: 8px;
        }
        .apf-dec-title {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          font-size: 12.5px;
          font-weight: 750;
          color: var(--ap-ink);
        }
        .apf-dec-meta {
          font-size: 11px;
          color: var(--ap-muted);
          margin-top: 2px;
          word-break: break-all;
        }
        .apf-dec-grid {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 8px;
        }
        .apf-dec-stage {
          padding: 8px 10px;
          border-radius: var(--ap-radius-sm);
          background: var(--ap-panel-soft);
          border: 1px solid var(--ap-border);
          display: flex;
          flex-direction: column;
          gap: 4px;
          min-width: 0;
        }
        .apf-dec-stage-k {
          font-size: 10.5px;
          font-weight: 700;
          color: var(--ap-muted);
          letter-spacing: 0.02em;
        }
        .apf-dec-stage-v {
          font-size: 12px;
          font-weight: 650;
          color: var(--ap-ink);
          line-height: 1.45;
          word-break: break-word;
        }
        .apf-dec-stage-s {
          font-size: 11px;
          color: var(--ap-muted);
          line-height: 1.4;
          word-break: break-word;
        }
        .apf-dec-meter {
          display: flex;
          flex-direction: column;
          gap: 3px;
          margin-top: 2px;
        }
        .apf-dec-meter-row {
          display: flex;
          justify-content: space-between;
          font-size: 11px;
          font-variant-numeric: tabular-nums;
        }
        .apf-dec-bar {
          height: 5px;
          border-radius: 999px;
          background: var(--ap-border);
          overflow: hidden;
        }
        .apf-dec-bar-fill {
          height: 100%;
          border-radius: 999px;
          transition: width 0.35s ease;
        }
        .apf-modal .apf-sec {
          margin: 14px 0 4px;
          padding-bottom: 4px;
          border-bottom: 1px solid var(--ap-accent-border);
          font-size: 12px;
          font-weight: 750;
          letter-spacing: 0.03em;
          color: var(--ap-accent);
        }
        .apf-modal .apf-kv-list {
          padding: 2px 12px;
          border-radius: var(--ap-radius-md);
          background: var(--ap-surface);
          border: 1px solid var(--ap-border);
        }
        .apf-modal .apf-kv {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          gap: 12px;
          padding: 7px 0;
          border-bottom: 1px solid var(--ap-border);
          font-size: 12.5px;
        }
        .apf-modal .apf-kv:last-child { border-bottom: none; }
        .apf-kv-list > .apf-sec:first-child { margin-top: 6px; }
        .apf-kv-k { color: var(--ap-muted); flex-shrink: 0; }
        .apf-kv-v { text-align: right; word-break: break-word; font-weight: 650; }
        .apf-diff-list {
          padding: 10px;
          display: flex;
          flex-direction: column;
          gap: 8px;
          max-height: 380px;
          overflow-y: auto;
          -webkit-overflow-scrolling: touch;
          overscroll-behavior: contain;
        }
        .apf-modal .apf-diff {
          display: block;
          flex: none;
          width: 100%;
          border-radius: var(--ap-radius-sm);
          border: 1px solid var(--ap-border);
          overflow: hidden;
          background: var(--ap-panel);
        }
        .apf-diff-meta {
          display: flex;
          justify-content: space-between;
          align-items: center;
          flex-wrap: wrap;
          gap: 6px;
          width: 100%;
          padding: 6px 10px;
          font-size: 11px;
          color: var(--ap-muted);
          border-bottom: 1px solid var(--ap-border);
        }
        .apf-diff-meta b { color: var(--ap-accent); font-weight: 700; }
        .apf-diff-cols { display: grid; grid-template-columns: 1fr 1fr; }
        @media (max-width: 600px) { .apf-diff-cols { grid-template-columns: 1fr; } }
        .apf-diff-before, .apf-diff-after { padding: 8px 10px; font-size: 12px; line-height: 1.65; white-space: pre-wrap; word-break: break-word; }
        .apf-diff-before { background: var(--ap-bad-soft); border-right: 1px solid var(--ap-border); }
        .apf-diff-after { background: var(--ap-good-soft); }
        @media (max-width: 600px) { .apf-diff-before { border-right: none; border-bottom: 1px solid var(--ap-border); } }
        .apf-diff-tag { display: block; margin-bottom: 2px; font-size: 10px; font-weight: 800; letter-spacing: 0.08em; }
        .apf-diff-before .apf-diff-tag { color: var(--ap-bad); }
        .apf-diff-after .apf-diff-tag { color: var(--ap-good); }
        .apf-model-row { display: flex; gap: 8px; flex-wrap: wrap; align-items: center; }
        .apf-tr-row { display: flex; justify-content: space-between; gap: 8px; }
        .apf-foot-group { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; justify-content: flex-end; }

        /* Runner (always animated — never frozen by reduced-motion) */
        .apf-run-rings { position: relative; width: 96px; height: 96px; margin: 4px auto 14px; display: grid; place-items: center; }
        .apf-run-ring { position: absolute; }
        .apf-live .apf-run-a { inset: 0; animation: apf-spin 1.9s linear infinite; transform-origin: 50% 50%; will-change: transform; }
        .apf-live .apf-run-b { inset: 11px; animation: apf-spin-rev 2.8s linear infinite; transform-origin: 50% 50%; will-change: transform; }
        .apf-live .apf-run-core { animation: apf-breathe 1.8s ease-in-out infinite; }
        .apf-run-beam-track { position: relative; width: 190px; height: 5px; margin: 12px auto 0; border-radius: 999px; overflow: hidden; background: var(--ap-panel-soft); }
        .apf-live .apf-run-beam {
          position: absolute;
          inset: 0;
          width: 45%;
          border-radius: 999px;
          background: linear-gradient(90deg, transparent, var(--ap-accent), var(--ap-secondary), transparent);
          animation: apf-beam 1.6s cubic-bezier(0.22, 1, 0.36, 1) infinite;
        }
        .apf-run-stages { display: flex; flex-wrap: wrap; justify-content: center; gap: 6px; margin-top: 12px; }
        .apf-run-stage {
          padding: 3px 10px;
          border-radius: 999px;
          border: 1px solid var(--ap-border);
          background: var(--ap-surface);
          font-size: 11px;
          color: var(--ap-muted);
        }

        /* Click ripple (fixed stage so React-managed DOM is never mutated) */
        .apf-ripple-stage { position: fixed; inset: 0; pointer-events: none; z-index: 2147483000; overflow: hidden; }
        .apf-ripple-clip { position: fixed; overflow: hidden; pointer-events: none; }
        .apf-ripple-dot {
          position: absolute;
          border-radius: 50%;
          background: radial-gradient(circle, var(--rp-a) 0%, var(--rp-b) 48%, transparent 74%);
          transform: scale(0);
          animation: apf-ripple 680ms cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }

        .apf-modal button:focus-visible,
        .apf-modal select:focus-visible,
        .apf-modal input:focus-visible,
        .apf-modal textarea:focus-visible,
        .apf-modal summary:focus-visible { outline: 2px solid var(--ap-secondary); outline-offset: 2px; }

        /* Mobile adaptation: viewport media query + dsh-pocket mobile layout */
        @media (max-width: 640px) {
          .apf-modal {
            width: calc(100vw - 12px) !important;
            max-width: calc(100vw - 12px) !important;
            margin: 6px auto !important;
            padding: 12px !important;
            padding-bottom: max(12px, env(safe-area-inset-bottom)) !important;
            max-height: calc(100dvh - 12px) !important;
            border-radius: 16px !important;
          }
          .apf-modal.apf-modal-flex {
            display: flex !important;
            flex-direction: column !important;
            align-items: stretch !important;
            justify-content: flex-start !important;
            height: calc(100dvh - 16px) !important;
            max-height: calc(100dvh - 16px) !important;
          }
          .apf-modal .apf-modal-inner { height: 100% !important; max-height: 100% !important; }
          .apf-head { gap: 6px; padding-bottom: 8px; margin-bottom: 8px; }
          .apf-modal .apf-sub { font-size: 10.5px; }
          .apf-head-brand { flex: 1 1 100%; gap: 9px; }
          .apf-logo { width: 32px !important; height: 32px !important; }
          .apf-modal .apf-title { font-size: 14px; }
          .apf-head-actions { width: 100%; justify-content: space-between; flex-wrap: wrap; gap: 6px; }
          .apf-modal .apf-btn { min-height: 34px; padding: 6px 11px; }
          .apf-modal .apf-btn-sm { min-height: 30px; padding: 4px 9px; }
          .apf-modal .apf-btn-icon { min-width: 34px; min-height: 34px; }
          .apf-presets { flex-wrap: nowrap; overflow-x: auto; scrollbar-width: none; -webkit-overflow-scrolling: touch; padding-bottom: 2px; }
          .apf-presets::-webkit-scrollbar { display: none; }
          .apf-presets > * { flex-shrink: 0; }
          .apf-modal .apf-tab-bar { flex-wrap: nowrap; overflow-x: auto; scrollbar-width: none; -webkit-overflow-scrolling: touch; border-radius: 14px; margin-bottom: 10px; }
          .apf-modal .apf-tab-bar::-webkit-scrollbar { display: none; }
          .apf-modal .apf-tab { flex: 0 0 auto; padding: 7px 11px; min-height: 34px; font-size: 11.5px; }
          .apf-fields { grid-template-columns: 1fr; gap: 8px; }
          .apf-kpis { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 6px; }
          .apf-dec-grid { grid-template-columns: 1fr; gap: 6px; }
          .apf-dec-card { padding: 10px 11px; }
          .apf-diff-cols { grid-template-columns: 1fr; }
          .apf-diff-before { border-right: none; border-bottom: 1px solid var(--ap-border); }
          .apf-diff-list { max-height: none; overflow-y: visible; padding: 8px; }
          .apf-modal .apf-hero { padding: 10px 12px; gap: 10px; }
          .apf-modal .apf-kv { flex-direction: column; gap: 2px; padding: 8px 0; }
          .apf-kv-v { text-align: left; width: 100%; }
          .apf-tr-row { flex-direction: column; gap: 2px; }
          .apf-model-row { flex-direction: column; align-items: stretch; }
          .apf-modal .apf-foot { gap: 6px; margin-top: 10px; padding-top: 10px; }
          .apf-foot-group { width: 100%; justify-content: flex-end; }
          .apf-modal .apf-foot .apf-btn { min-height: 36px; }
        }
        body[data-dsh-pocket-layout="mobile"] .apf-modal {
          width: calc(100vw - 12px) !important;
          max-width: calc(100vw - 12px) !important;
          margin: 6px auto !important;
          padding: 12px !important;
          padding-bottom: max(12px, env(safe-area-inset-bottom)) !important;
          max-height: calc(100dvh - 12px) !important;
          border-radius: 16px !important;
        }
        body[data-dsh-pocket-layout="mobile"] .apf-modal.apf-modal-flex {
          display: flex !important;
          flex-direction: column !important;
          align-items: stretch !important;
          justify-content: flex-start !important;
          height: calc(100dvh - 16px) !important;
          max-height: calc(100dvh - 16px) !important;
        }
        body[data-dsh-pocket-layout="mobile"] .apf-modal .apf-modal-inner { height: 100% !important; max-height: 100% !important; }
        body[data-dsh-pocket-layout="mobile"] .apf-head { gap: 6px; padding-bottom: 8px; margin-bottom: 8px; }
        body[data-dsh-pocket-layout="mobile"] .apf-modal .apf-sub { font-size: 10.5px; }
        body[data-dsh-pocket-layout="mobile"] .apf-head-brand { flex: 1 1 100%; gap: 9px; }
        body[data-dsh-pocket-layout="mobile"] .apf-logo { width: 32px !important; height: 32px !important; }
        body[data-dsh-pocket-layout="mobile"] .apf-modal .apf-title { font-size: 14px; }
        body[data-dsh-pocket-layout="mobile"] .apf-head-actions { width: 100%; justify-content: space-between; flex-wrap: wrap; gap: 6px; }
        body[data-dsh-pocket-layout="mobile"] .apf-modal .apf-btn { min-height: 34px; padding: 6px 11px; }
        body[data-dsh-pocket-layout="mobile"] .apf-modal .apf-btn-sm { min-height: 30px; padding: 4px 9px; }
        body[data-dsh-pocket-layout="mobile"] .apf-modal .apf-btn-icon { min-width: 34px; min-height: 34px; }
        body[data-dsh-pocket-layout="mobile"] .apf-presets { flex-wrap: nowrap; overflow-x: auto; scrollbar-width: none; -webkit-overflow-scrolling: touch; padding-bottom: 2px; }
        body[data-dsh-pocket-layout="mobile"] .apf-presets::-webkit-scrollbar { display: none; }
        body[data-dsh-pocket-layout="mobile"] .apf-presets > * { flex-shrink: 0; }
        body[data-dsh-pocket-layout="mobile"] .apf-modal .apf-tab-bar { flex-wrap: nowrap; overflow-x: auto; scrollbar-width: none; -webkit-overflow-scrolling: touch; border-radius: 14px; margin-bottom: 10px; }
        body[data-dsh-pocket-layout="mobile"] .apf-modal .apf-tab-bar::-webkit-scrollbar { display: none; }
        body[data-dsh-pocket-layout="mobile"] .apf-modal .apf-tab { flex: 0 0 auto; padding: 7px 11px; min-height: 34px; font-size: 11.5px; }
        body[data-dsh-pocket-layout="mobile"] .apf-fields { grid-template-columns: 1fr; gap: 8px; }
        body[data-dsh-pocket-layout="mobile"] .apf-kpis { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 6px; }
        body[data-dsh-pocket-layout="mobile"] .apf-dec-grid { grid-template-columns: 1fr; gap: 6px; }
        body[data-dsh-pocket-layout="mobile"] .apf-dec-card { padding: 10px 11px; }
        body[data-dsh-pocket-layout="mobile"] .apf-diff-cols { grid-template-columns: 1fr; }
        body[data-dsh-pocket-layout="mobile"] .apf-diff-before { border-right: none; border-bottom: 1px solid var(--ap-border); }
        body[data-dsh-pocket-layout="mobile"] .apf-diff-list { max-height: none; overflow-y: visible; padding: 8px; }
        body[data-dsh-pocket-layout="mobile"] .apf-modal .apf-hero { padding: 10px 12px; gap: 10px; }
        body[data-dsh-pocket-layout="mobile"] .apf-modal .apf-kv { flex-direction: column; gap: 2px; padding: 8px 0; }
        body[data-dsh-pocket-layout="mobile"] .apf-kv-v { text-align: left; width: 100%; }
        body[data-dsh-pocket-layout="mobile"] .apf-tr-row { flex-direction: column; gap: 2px; }
        body[data-dsh-pocket-layout="mobile"] .apf-model-row { flex-direction: column; align-items: stretch; }
        body[data-dsh-pocket-layout="mobile"] .apf-modal .apf-foot { gap: 6px; margin-top: 10px; padding-top: 10px; }
        body[data-dsh-pocket-layout="mobile"] .apf-foot-group { width: 100%; justify-content: flex-end; }
        body[data-dsh-pocket-layout="mobile"] .apf-modal .apf-foot .apf-btn { min-height: 36px; }

        /* Reduced motion: soften decoration only — functional loading indicators keep moving */
        @media (prefers-reduced-motion: reduce) {
          .apf-modal .apf-bg *,
          .apf-modal .apf-bg::before,
          .apf-ripple-stage * {
            animation-duration: 0.01ms !important;
            animation-iteration-count: 1 !important;
          }
          .apf-modal .apf-btn, .apf-modal .apf-tab, .apf-modal .apf-switch-thumb { transition-duration: 0.01ms !important; }
        }
      `

    function ensureAutoProofStyles() {
      if (typeof document === 'undefined' || !document.head) return
      const existing = document.getElementById('dsh-autoproof-ui-style')
      if (existing && existing.dataset.ver === STYLE_VER && existing.textContent === AUTOPROOF_CSS) return
      if (existing) existing.remove()
      const style = document.createElement('style')
      style.id = 'dsh-autoproof-ui-style'
      style.dataset.ver = STYLE_VER
      style.textContent = AUTOPROOF_CSS
      document.head.appendChild(style)
    }

    // ── 圖示（內聯 SVG，不用 Emoji）──
    const AP_ICON_PATHS = {
      shield: 'M12 3L4 7v5c0 4.97 3.42 9.5 8 10.5 4.58-1 8-5.53 8-10.5V7l-8-4zM9 12.2l2.2 2.2 4.3-4.6',
      leaf: 'M5 19C5 10 10 5 19 5c0 9-5 14-14 14zM5 19l7-7',
      cloud: 'M7 18a4 4 0 0 1-.5-7.97A5.5 5.5 0 0 1 17 8.5a4.5 4.5 0 0 1 .5 9.5H7z',
      spark: 'M12 3l2.2 6.2L20 11l-5.8 2.2L12 19l-2.2-5.8L4 11l5.8-1.8L12 3z',
      bolt: 'M13 2L4 14h7l-1 8 10-12h-7l0-8z',
      scale: 'M12 3v18M5 7h14M6 7l-3 6h6l-3-6zm12 0l-3 6h6l-3-6z',
      upload: 'M12 16V4m0 0l-4 4m4-4l4 4M4 18v2h16v-2',
      undo: 'M9 14L4 9l5-5M20 20v-7a4 4 0 0 0-4-4H4',
      sliders: 'M4 7h10M18 7h2M4 17h2M10 17h10M14 4v6M6 14v6',
      db: 'M4 5c0-1.1 3.6-2 8-2s8 .9 8 2-3.6 2-8 2-8-.9-8-2zM4 5v14c0 1.1 3.6 2 8 2s8-.9 8-2V5M4 12c0 1.1 3.6 2 8 2s8-.9 8-2',
      check: 'M20 6L9 17l-5-5',
      close: 'M18 6L6 18M6 6l12 12',
      compass: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM15.5 8.5l-2 5-5 2 2-5 5-2z',
      edit: 'M4 20h4L19 9l-4-4L4 16v4zM13 7l4 4',
      sun: 'M12 3v2M12 19v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M3 12h2M19 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z',
      moon: 'M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z',
    }

    function apIcon(name, size = 13) {
      return h(
        'svg',
        {
          width: size,
          height: size,
          viewBox: '0 0 24 24',
          fill: 'none',
          stroke: 'currentColor',
          strokeWidth: 2,
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
          'aria-hidden': 'true',
          style: { flex: 'none' },
        },
        h('path', { d: AP_ICON_PATHS[name] || AP_ICON_PATHS.spark })
      )
    }

    function renderBrandLogo(boxSize = 36) {
      const iconSize = Math.round(boxSize * 0.56)
      return h('div', { className: 'apf-logo', style: { width: `${boxSize}px`, height: `${boxSize}px` } }, apIcon('shield', iconSize))
    }

    // ── 氛圍層：雙色光暈＋緩轉軌道線稿＋游標聚光（--lx/--ly）──
    function renderAtmos() {
      return h(
        'div',
        { className: 'apf-bg', 'aria-hidden': 'true' },
        h(
          'svg',
          { className: 'apf-orbits', viewBox: '0 0 740 520', preserveAspectRatio: 'xMidYMid slice', fill: 'none' },
          h(
            'g',
            { stroke: 'var(--ap-accent)', strokeWidth: 1.1 },
            h('circle', { cx: 620, cy: 80, r: 115, strokeDasharray: '5 8', className: 'apf-orbit-spin' }),
            h('circle', { cx: 620, cy: 80, r: 190, strokeOpacity: 0.55 }),
            h('path', { d: 'M 380 -10 C 480 140, 580 220, 760 280', strokeDasharray: '10 8', className: 'apf-silk' })
          ),
          h(
            'g',
            { stroke: 'var(--ap-secondary)', strokeWidth: 1.1 },
            h('circle', { cx: 90, cy: 460, r: 110, strokeDasharray: '4 7', className: 'apf-orbit-rev' }),
            h('circle', { cx: 155, cy: 370, r: 4, fill: 'var(--ap-secondary)', className: 'apf-node' }),
            h('circle', { cx: 535, cy: 145, r: 4, fill: 'var(--ap-accent)', className: 'apf-node' })
          )
        )
      )
    }

    function trackSpotlight(e) {
      try {
        const el = e.currentTarget
        if (!el || typeof el.getBoundingClientRect !== 'function') return
        const r = el.getBoundingClientRect()
        el.style.setProperty('--lx', `${Math.round(e.clientX - r.left)}px`)
        el.style.setProperty('--ly', `${Math.round(e.clientY - r.top)}px`)
      } catch {}
    }

    function ensureRippleStage() {
      if (typeof document === 'undefined' || !document.body) return null
      const existing = document.getElementById('dsh-autoproof-ripple-stage')
      if (existing) return existing
      const stage = document.createElement('div')
      stage.id = 'dsh-autoproof-ripple-stage'
      stage.className = 'apf-ripple-stage'
      stage.setAttribute('aria-hidden', 'true')
      document.body.appendChild(stage)
      return stage
    }

    function spawnRipple(e) {
      try {
        if (typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
        const target = e && e.target && typeof e.target.closest === 'function' ? e.target.closest('.apf-btn, .apf-tab, .apf-locale-btn') : null
        if (!target || target.disabled || typeof target.getBoundingClientRect !== 'function') return
        const stage = ensureRippleStage()
        if (!stage) return
        const rect = target.getBoundingClientRect()
        if (!rect || rect.width <= 0 || rect.height <= 0) return
        const cs = window.getComputedStyle(target)
        const accent = (cs.getPropertyValue('--ap-accent') || '').trim() || '#1868CE'
        const secondary = (cs.getPropertyValue('--ap-secondary') || '').trim() || '#0F8B8D'
        const clip = document.createElement('div')
        clip.className = 'apf-ripple-clip'
        clip.style.left = `${rect.left}px`
        clip.style.top = `${rect.top}px`
        clip.style.width = `${rect.width}px`
        clip.style.height = `${rect.height}px`
        clip.style.borderRadius = cs.borderRadius || '999px'
        clip.style.setProperty('--rp-a', `color-mix(in srgb, ${accent} 50%, transparent)`)
        clip.style.setProperty('--rp-b', `color-mix(in srgb, ${secondary} 30%, transparent)`)
        const size = Math.max(rect.width, rect.height) * 0.65
        const dot = document.createElement('span')
        dot.className = 'apf-ripple-dot'
        dot.style.width = `${size}px`
        dot.style.height = `${size}px`
        dot.style.left = `${(Number.isFinite(e.clientX) ? e.clientX - rect.left : rect.width / 2) - size / 2}px`
        dot.style.top = `${(Number.isFinite(e.clientY) ? e.clientY - rect.top : rect.height / 2) - size / 2}px`
        clip.appendChild(dot)
        stage.appendChild(clip)
        setTimeout(() => { try { clip.remove() } catch {} }, 720)
      } catch {}
    }

    const MODAL_INNER_STYLE = {
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'stretch',
      justifyContent: 'flex-start',
      width: '100%',
      minWidth: 0,
      minHeight: 0,
      flex: '1 1 auto',
    }

    function shellProps(extraClass, style) {
      const isFlexCol = String(extraClass || '').split(/\s+/).includes('apf-modal-flex')
      const mergedStyle = isFlexCol
        ? Object.assign(
            {
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'stretch',
              justifyContent: 'flex-start',
            },
            style || {}
          )
        : style
      return {
        className: extraClass ? `apf-modal ${extraClass}` : 'apf-modal',
        lang: activeLocale === 'zh-CN' ? 'zh-Hans' : 'zh-Hant',
        'data-ap-theme': getTheme(),
        style: mergedStyle,
        onPointerMove: trackSpotlight,
        onPointerDown: spawnRipple,
      }
    }

    // ── 亮暗色切換開關（亮 / 暗）──
    function ThemeSwitch() {
      const resolved = useTheme()
      const loc = useLocale()
      const opts = [
        ['light', 'sun', '亮', loc === 'zh-CN' ? '亮色模式' : '亮色模式'],
        ['dark', 'moon', '暗', loc === 'zh-CN' ? '暗色模式' : '暗色模式'],
      ]
      return rawH(
        'div',
        { className: 'apf-locale-switch', role: 'group', 'aria-label': loc === 'zh-CN' ? '亮暗主题切换' : '亮暗主題切換' },
        ...opts.map(([id, icon, label, full]) =>
          rawH(
            'button',
            {
              key: id,
              type: 'button',
              className: `apf-locale-btn${resolved === id ? ' is-active' : ''}`,
              'aria-pressed': resolved === id,
              title: full,
              onClick: () => setTheme(id),
            },
            apIcon(icon, 12),
            rawH('span', null, label)
          )
        )
      )
    }

    // ── 簡繁切換開關（繁 / 简）──
    function LocaleSwitch() {
      const loc = useLocale()
      const opts = [['zh-TW', '繁', '繁體中文'], ['zh-CN', '简', '简体中文']]
      return rawH(
        'div',
        { className: 'apf-locale-switch', role: 'group', 'aria-label': loc === 'zh-CN' ? '简繁切换' : '簡繁切換' },
        ...opts.map(([id, short, full]) =>
          rawH(
            'button',
            {
              key: id,
              type: 'button',
              className: `apf-locale-btn${loc === id ? ' is-active' : ''}`,
              'aria-pressed': loc === id,
              title: full,
              onClick: () => setLocale(id),
            },
            short
          )
        )
      )
    }


    const TIER_BADGE = {
      local: { text: '純本地 0 Token', bg: 'var(--ap-good-soft)', color: 'var(--ap-good)', border: '1px solid var(--ap-good-border)' },
      hybrid: { text: '本地＋安全分流', bg: 'var(--ap-warn-soft)', color: 'var(--ap-warn)', border: '1px solid var(--ap-warn-border)' },
      online: { text: '線上 Tier 2', bg: 'var(--ap-accent-soft)', color: 'var(--ap-accent)', border: '1px solid var(--ap-accent-border)' },
    }

    const GROUP_TABS = [
      { id: 'core', label: '總控與安全分流', icon: 'sliders' },
      { id: 'local', label: '純本地淨化', icon: 'leaf' },
      { id: 'tier2', label: '線上改寫與保護', icon: 'cloud' },
      { id: 'style', label: '正面文風', icon: 'spark' },
    ]

    const ADVANCED_FIELD_KEYS = new Set([
      'dashLimit', 'shortParaLimit', 'dunhaoLimit', 'rainLimit',
      'historyWindow', 'targetedFeedback', 'contrastiveExemplars', 'bestOfN', 'tier2BatchMode', 'tier2Concurrency',
    ])

    const SETTINGS_PRESETS = [
      {
        id: 'local_fast',
        label: '純本地極速 (0 Token)',
        icon: 'bolt',
        desc: '完全不呼叫雲端模型，僅於本地修復簡繁／專名／引號／廢話／工具殘片並執行行為統計',
        values: {
          enabled: true, nsfwRouting: 'local_only', tier2: false, mode: 'standard',
          charFixMode: 'full', aiLexiconLevel: 'balanced', localRhythmAudit: 'full',
          preCleanFillers: true, metaLeakGuard: 'clean', cooldownPool: 'inject',
          narrativeSteering: 'inject', entityLockMode: 'auto_and_custom', utteranceGate: 'adaptive',
          povLeakGuard: 'adaptive', stagnationNudge: 'adaptive',
        },
      },
      {
        id: 'flash_lite',
        label: 'Flash 輕量精準',
        icon: 'bolt',
        desc: '專為 Flash／輕量前台模型設計：1400 字低雜訊預算＋1～2 段範例＋最多 2 條提醒＋關閉 VS 避免思考外洩',
        values: {
          enabled: true, nsfwRouting: 'bypass_local', tier2: true, tier2Route: 'text',
          mode: 'standard', writerTier: 'flash', charFixMode: 'full', aiLexiconLevel: 'balanced',
          localRhythmAudit: 'full', preCleanFillers: true, metaLeakGuard: 'clean',
          protectDialogue: 'smart', hallucinationGuard: 'strict', modelFamilyAdapt: 'behavioral',
          aestheticPrompt: 'deep', preHint: true, targetedFeedback: true,
          contrastiveExemplars: true, bestOfN: '1', tier2BatchMode: 'batch',
          tier2EditStrategy: 'auto', tier2ReasoningPolicy: 'auto_tiered',
          cooldownPool: 'inject', narrativeSteering: 'inject', entityLockMode: 'auto_and_custom',
          utteranceGate: 'adaptive', povLeakGuard: 'adaptive', stagnationNudge: 'adaptive',
          styleCardEnabled: true, sampleAnchorsEnabled: true, verbalizedSampling: false,
        },
      },
      {
        id: 'balanced',
        label: '日常長篇平衡（推薦）',
        icon: 'scale',
        desc: 'NSFW 留本地＋安全段 5 批送修＋智能對話保護＋全本地防護全開',
        values: {
          enabled: true, nsfwRouting: 'bypass_local', tier2: true, tier2Route: 'text',
          mode: 'standard', writerTier: 'flagship', charFixMode: 'full', aiLexiconLevel: 'balanced',
          localRhythmAudit: 'full', preCleanFillers: true, metaLeakGuard: 'clean',
          protectDialogue: 'smart', hallucinationGuard: 'strict', modelFamilyAdapt: 'behavioral',
          aestheticPrompt: 'deep', preHint: true, targetedFeedback: true,
          contrastiveExemplars: true, bestOfN: '1', tier2BatchMode: 'batch',
          tier2EditStrategy: 'auto', tier2ReasoningPolicy: 'auto_tiered',
          cooldownPool: 'inject', narrativeSteering: 'inject', entityLockMode: 'auto_and_custom',
          utteranceGate: 'adaptive', povLeakGuard: 'adaptive', stagnationNudge: 'adaptive',
        },
      },
      {
        id: 'deep_style',
        label: '深度精修＋文風移植',
        icon: 'spark',
        desc: '積極力道＋智能雙候補 Best-of-N＋Verbalized Sampling＋開啟正面文風與範例輪轉',
        values: {
          enabled: true, nsfwRouting: 'bypass_local', tier2: true, mode: 'aggressive',
          writerTier: 'flagship',
          charFixMode: 'full', aiLexiconLevel: 'strict', localRhythmAudit: 'full',
          preCleanFillers: true, metaLeakGuard: 'clean', protectDialogue: 'smart',
          hallucinationGuard: 'strict', modelFamilyAdapt: 'behavioral', aestheticPrompt: 'deep',
          preHint: true, targetedFeedback: true, contrastiveExemplars: true,
          bestOfN: 'smart_2', tier2BatchMode: 'batch', tier2EditStrategy: 'auto', tier2ReasoningPolicy: 'auto_tiered', cooldownPool: 'inject',
          narrativeSteering: 'inject', entityLockMode: 'auto_and_custom', utteranceGate: 'adaptive',
          povLeakGuard: 'adaptive', stagnationNudge: 'adaptive',
          styleCardEnabled: true, sampleAnchorsEnabled: true, verbalizedSampling: true,
        },
      },
    ]

    function decodeNovelBuffer(buf) {
      const bytes = new Uint8Array(buf)
      if (bytes.length >= 2 && bytes[0] === 0xff && bytes[1] === 0xfe) {
        return new TextDecoder('utf-16le').decode(bytes.subarray(2))
      }
      if (bytes.length >= 2 && bytes[0] === 0xfe && bytes[1] === 0xff) {
        return new TextDecoder('utf-16be').decode(bytes.subarray(2))
      }
      if (bytes.length >= 3 && bytes[0] === 0xef && bytes[1] === 0xbb && bytes[2] === 0xbf) {
        return new TextDecoder('utf-8').decode(bytes.subarray(3))
      }
      try {
        return new TextDecoder('utf-8', { fatal: true }).decode(bytes)
      } catch {
        // 常見繁簡小說檔案使用 GB18030 / GBK 或 Big5 編碼
        let bestText = ''
        let bestScore = -Infinity
        for (const enc of ['gb18030', 'big5', 'utf-8']) {
          try {
            const decoded = new TextDecoder(enc).decode(bytes)
            const probe = decoded.slice(0, 6000)
            const bad = (probe.match(/\uFFFD/g) || []).length
            const cjk = (probe.match(/[\u4e00-\u9fff]/g) || []).length
            const score = cjk - bad * 40
            if (score > bestScore) {
              bestScore = score
              bestText = decoded
            }
          } catch {
            // 瀏覽器不支援該編碼時略過
          }
        }
        return bestText || new TextDecoder('utf-8').decode(bytes)
      }
    }

    function parseZipEntries(buf) {
      const bytes = buf instanceof Uint8Array ? buf : new Uint8Array(buf)
      if (bytes.length < 22) {
        throw new Error('無效的 EPUB／ZIP 檔案結構（檔案過小）')
      }
      const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
      const minEocd = Math.max(0, bytes.length - 65557)
      let eocdPos = -1
      let fallbackEocd = -1
      for (let pos = bytes.length - 22; pos >= minEocd; pos--) {
        if (view.getUint32(pos, true) !== 0x06054b50) continue
        const commentLen = view.getUint16(pos + 20, true)
        if (pos + 22 + commentLen === bytes.length) {
          eocdPos = pos
          break
        }
        if (fallbackEocd < 0 && pos + 22 + commentLen <= bytes.length) {
          fallbackEocd = pos
        }
      }
      if (eocdPos < 0) eocdPos = fallbackEocd
      if (eocdPos < 0) {
        throw new Error('無效的 EPUB／ZIP 檔案結構（找不到目錄結尾）')
      }

      let entryCount = view.getUint16(eocdPos + 10, true)
      let cdSize = view.getUint32(eocdPos + 12, true)
      let cdOffset = view.getUint32(eocdPos + 16, true)

      if (entryCount === 0xffff || cdSize === 0xffffffff || cdOffset === 0xffffffff) {
        const locPos = eocdPos - 20
        if (locPos >= 0 && view.getUint32(locPos, true) === 0x07064b50) {
          const z64Offset = Number(view.getBigUint64(locPos + 8, true))
          if (z64Offset >= 0 && z64Offset + 56 <= bytes.length && view.getUint32(z64Offset, true) === 0x06064b50) {
            entryCount = Number(view.getBigUint64(z64Offset + 32, true))
            cdSize = Number(view.getBigUint64(z64Offset + 40, true))
            cdOffset = Number(view.getBigUint64(z64Offset + 48, true))
          }
        }
      }

      if (cdOffset < 0 || cdOffset >= bytes.length) {
        throw new Error('無效的 EPUB／ZIP 目錄位移')
      }

      const entries = []
      const byPath = new Map()
      const byLowerPath = new Map()
      let ptr = cdOffset
      const cdLimit = Math.min(bytes.length, cdOffset + cdSize)

      for (let i = 0; i < entryCount && ptr + 46 <= cdLimit; i++) {
        if (view.getUint32(ptr, true) !== 0x02014b50) break
        const flags = view.getUint16(ptr + 8, true)
        const method = view.getUint16(ptr + 10, true)
        let compSize = view.getUint32(ptr + 20, true)
        let uncompSize = view.getUint32(ptr + 24, true)
        const nameLen = view.getUint16(ptr + 28, true)
        const extraLen = view.getUint16(ptr + 30, true)
        const commentLen = view.getUint16(ptr + 32, true)
        let localHeaderOffset = view.getUint32(ptr + 42, true)

        const nameStart = ptr + 46
        const extraStart = nameStart + nameLen
        const nextPtr = extraStart + extraLen + commentLen
        if (nextPtr > bytes.length) break

        if (uncompSize === 0xffffffff || compSize === 0xffffffff || localHeaderOffset === 0xffffffff) {
          let ex = extraStart
          const exEnd = extraStart + extraLen
          while (ex + 4 <= exEnd) {
            const headerId = view.getUint16(ex, true)
            const dataSize = view.getUint16(ex + 2, true)
            if (headerId === 0x0001) {
              let fPos = ex + 4
              const fEnd = Math.min(exEnd, fPos + dataSize)
              if (uncompSize === 0xffffffff && fPos + 8 <= fEnd) {
                uncompSize = Number(view.getBigUint64(fPos, true))
                fPos += 8
              }
              if (compSize === 0xffffffff && fPos + 8 <= fEnd) {
                compSize = Number(view.getBigUint64(fPos, true))
                fPos += 8
              }
              if (localHeaderOffset === 0xffffffff && fPos + 8 <= fEnd) {
                localHeaderOffset = Number(view.getBigUint64(fPos, true))
              }
              break
            }
            ex += 4 + dataSize
          }
        }

        const nameBytes = bytes.subarray(nameStart, nameStart + nameLen)
        let rawName = ''
        if ((flags & 0x0800) !== 0) {
          rawName = new TextDecoder('utf-8').decode(nameBytes)
        } else {
          try {
            rawName = new TextDecoder('utf-8', { fatal: true }).decode(nameBytes)
          } catch {
            rawName = decodeNovelBuffer(nameBytes)
          }
        }
        const normName = rawName.replace(/\\/g, '/').replace(/^(?:\.\/|\/)+/, '')
        if (normName && !normName.endsWith('/')) {
          const entry = { name: normName, method, compSize, uncompSize, localHeaderOffset }
          entries.push(entry)
          byPath.set(normName, entry)
          byLowerPath.set(normName.toLowerCase(), entry)
        }
        ptr = nextPtr
      }

      if (!entries.length) {
        throw new Error('EPUB／ZIP 檔案中找不到任何項目')
      }
      return { bytes, view, entries, byPath, byLowerPath }
    }

    async function inflateRawBytes(compressed) {
      if (typeof DecompressionStream !== 'function') {
        throw new Error('當前環境不支援內建解壓（DecompressionStream），請升級瀏覽器或先轉存為 .txt')
      }
      const ds = new DecompressionStream('deflate-raw')
      const reader = ds.readable.getReader()
      const writer = ds.writable.getWriter()

      const readPromise = (async () => {
        const chunks = []
        let total = 0
        while (true) {
          const { done, value } = await reader.read()
          if (done) break
          if (value && value.byteLength) {
            chunks.push(value)
            total += value.byteLength
          }
        }
        const out = new Uint8Array(total)
        let offset = 0
        for (const chunk of chunks) {
          out.set(chunk, offset)
          offset += chunk.byteLength
        }
        return out
      })()

      const payload = compressed.byteOffset === 0 && compressed.byteLength === compressed.buffer.byteLength
        ? compressed
        : compressed.slice()
      try {
        await writer.write(payload)
        await writer.close()
      } catch (err) {
        readPromise.catch(() => {})
        throw err
      }
      return readPromise
    }

    async function readZipEntryBytes(bytes, view, entry) {
      const lh = entry.localHeaderOffset
      if (lh < 0 || lh + 30 > bytes.length || view.getUint32(lh, true) !== 0x04034b50) {
        throw new Error(`EPUB 項目標頭損毀：${entry.name}`)
      }
      const lfNameLen = view.getUint16(lh + 26, true)
      const lfExtraLen = view.getUint16(lh + 28, true)
      const dataStart = lh + 30 + lfNameLen + lfExtraLen
      const dataEnd = dataStart + entry.compSize
      if (dataStart < 0 || dataEnd > bytes.length) {
        throw new Error(`EPUB 項目資料範圍無效：${entry.name}`)
      }
      const slice = bytes.subarray(dataStart, dataEnd)
      if (entry.method === 0) return slice
      if (entry.method === 8) return inflateRawBytes(slice)
      throw new Error(`不支援的 ZIP 壓縮方式 (method ${entry.method})`)
    }

    function resolveZipRelativePath(baseDir, href) {
      const cleanHref = String(href || '').split('#')[0].split('?')[0].trim()
      if (!cleanHref) return ''
      let decodedHref = cleanHref
      try {
        decodedHref = decodeURIComponent(cleanHref)
      } catch {
        // 保留原路徑以避免無效百分比編碼拋錯
      }
      const joined = decodedHref.startsWith('/')
        ? decodedHref.slice(1)
        : (baseDir ? `${baseDir}/${decodedHref}` : decodedHref)
      const parts = joined.replace(/\\/g, '/').split('/')
      const out = []
      for (const seg of parts) {
        if (!seg || seg === '.') continue
        if (seg === '..') {
          if (out.length) out.pop()
        } else {
          out.push(seg)
        }
      }
      return out.join('/')
    }

    function parseXmlAttrs(tagStr) {
      const attrs = Object.create(null)
      const re = /([a-zA-Z0-9:_-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g
      let m
      while ((m = re.exec(tagStr)) !== null) {
        attrs[m[1].toLowerCase()] = m[2] !== undefined ? m[2] : (m[3] || '')
      }
      return attrs
    }

    function decodeHtmlEntities(str) {
      const NAMED = {
        nbsp: ' ',
        ensp: ' ',
        emsp: '\u3000',
        amp: '&',
        lt: '<',
        gt: '>',
        quot: '"',
        apos: "'",
        mdash: '—',
        ndash: '–',
        hellip: '…',
        ldquo: '“',
        rdquo: '”',
        lsquo: '‘',
        rsquo: '’',
      }
      return String(str || '').replace(/&(#x[0-9a-fA-F]+|#\d+|[a-zA-Z]+);/g, (full, ent) => {
        if (ent.startsWith('#x') || ent.startsWith('#X')) {
          const cp = parseInt(ent.slice(2), 16)
          return Number.isFinite(cp) && cp >= 0 && cp <= 0x10ffff ? String.fromCodePoint(cp) : full
        }
        if (ent.startsWith('#')) {
          const cp = parseInt(ent.slice(1), 10)
          return Number.isFinite(cp) && cp >= 0 && cp <= 0x10ffff ? String.fromCodePoint(cp) : full
        }
        const key = ent.toLowerCase()
        return Object.prototype.hasOwnProperty.call(NAMED, key) ? NAMED[key] : full
      })
    }

    function collapseInlineWhitespace(str) {
      let s = String(str || '')
      let prev
      do {
        prev = s
        s = s.replace(/([\u3000-\u9fff\uf900-\ufaff\uff00-\uffef])[\r\n\t ]+([\u3000-\u9fff\uf900-\ufaff\uff00-\uffef])/g, '$1$2')
      } while (s !== prev)
      return s.replace(/[\r\n\t]+/g, ' ')
    }

    function htmlToNovelText(html) {
      const raw = String(html || '')
      if (!raw.trim()) return ''
      let combined = ''
      if (typeof DOMParser === 'function') {
        const doc = new DOMParser().parseFromString(raw, 'text/html')
        const SKIP_TAGS = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'SVG', 'MATH', 'TEMPLATE', 'HEAD', 'RT', 'RP'])
        const BLOCK_TAGS = new Set(['P', 'DIV', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'LI', 'BLOCKQUOTE', 'SECTION', 'ARTICLE', 'TR', 'DT', 'DD', 'HR', 'PRE'])
        const parts = []
        const walk = (node) => {
          if (!node) return
          if (node.nodeType === 3) {
            parts.push(collapseInlineWhitespace(node.nodeValue || ''))
            return
          }
          if (node.nodeType !== 1) return
          const tag = String(node.tagName || '').toUpperCase()
          if (SKIP_TAGS.has(tag)) return
          if (tag === 'BR') {
            parts.push('\n')
            return
          }
          const isBlock = BLOCK_TAGS.has(tag)
          if (isBlock) parts.push('\n')
          const children = node.childNodes || []
          for (let i = 0; i < children.length; i++) walk(children[i])
          if (isBlock) parts.push('\n')
        }
        walk(doc.body || doc.documentElement)
        combined = parts.join('')
      } else {
        let s = raw
          .replace(/<!--[\s\S]*?-->/g, '')
          .replace(/<(head|script|style|noscript|svg|math|template|rt|rp)\b[^>]*>[\s\S]*?<\/\1>/gi, '')
        s = collapseInlineWhitespace(s)
          .replace(/<br\s*\/?>/gi, '\n')
          .replace(/<\/?(?:p|div|h[1-6]|li|blockquote|section|article|tr|dt|dd|hr|pre)\b[^>]*>/gi, '\n')
          .replace(/<[^>]+>/g, '')
        combined = decodeHtmlEntities(s)
      }
      return combined
        .split('\n')
        .map((line) => line.replace(/^[\s\u3000\u00a0]+|[\s\u3000\u00a0]+$/g, ''))
        .filter(Boolean)
        .join('\n')
    }

    async function decodeEpubBuffer(buf) {
      const { bytes, view, entries, byPath, byLowerPath } = parseZipEntries(buf)
      const findEntry = (p) => {
        const norm = String(p || '').replace(/\\/g, '/').replace(/^(?:\.\/|\/)+/, '')
        return byPath.get(norm) || byLowerPath.get(norm.toLowerCase()) || null
      }

      const drmEncryptedPaths = new Set()
      const encEntry = findEntry('META-INF/encryption.xml')
      if (encEntry) {
        try {
          const encBytes = await readZipEntryBytes(bytes, view, encEntry)
          const encXml = decodeNovelBuffer(encBytes)
          const blockRe = /<([a-zA-Z0-9_-]+:)?EncryptedData\b[\s\S]*?<\/\1EncryptedData>/gi
          let bm
          while ((bm = blockRe.exec(encXml)) !== null) {
            const block = bm[0]
            const algMatch = block.match(/EncryptionMethod\b[^>]*\bAlgorithm\s*=\s*(?:"([^"]*)"|'([^']*)')/i)
            const alg = String(algMatch?.[1] ?? algMatch?.[2] ?? '').trim()
            if (alg === 'http://www.idpf.org/2008/embedding' || alg === 'http://ns.adobe.com/pdf/enc#RC') {
              continue
            }
            const uriMatch = block.match(/CipherReference\b[^>]*\bURI\s*=\s*(?:"([^"]*)"|'([^']*)')/i)
            const uri = String(uriMatch?.[1] ?? uriMatch?.[2] ?? '').trim()
            if (uri) {
              drmEncryptedPaths.add(resolveZipRelativePath('', uri).toLowerCase())
            }
          }
        } catch {
          // 忽略損毀的非標準 encryption.xml
        }
      }

      let opfEntry = null
      const containerEntry = findEntry('META-INF/container.xml')
      if (containerEntry) {
        try {
          const cBytes = await readZipEntryBytes(bytes, view, containerEntry)
          const cXml = decodeNovelBuffer(cBytes)
          const rfRe = /<rootfile\b([^>]*)\/?>/gi
          let rm
          while ((rm = rfRe.exec(cXml)) !== null) {
            const attrs = parseXmlAttrs(rm[1] || '')
            if (attrs['full-path']) {
              opfEntry = findEntry(attrs['full-path'])
              if (opfEntry) break
            }
          }
        } catch {
          // fallback 至掃描 .opf
        }
      }
      if (!opfEntry) {
        opfEntry = entries.find((en) => /\.opf$/i.test(en.name) && !en.name.startsWith('__MACOSX/')) || null
      }

      let title = ''
      let chapters = []
      if (opfEntry) {
        try {
          const opfBytes = await readZipEntryBytes(bytes, view, opfEntry)
          const opfXml = decodeNovelBuffer(opfBytes)
          const opfSlash = opfEntry.name.lastIndexOf('/')
          const opfDir = opfSlash >= 0 ? opfEntry.name.slice(0, opfSlash) : ''

          const titleMatch = opfXml.match(/<(?:[a-zA-Z0-9_-]+:)?title\b[^>]*>([\s\S]*?)<\/(?:[a-zA-Z0-9_-]+:)?title>/i)
          if (titleMatch) {
            title = decodeHtmlEntities(titleMatch[1].replace(/<[^>]+>/g, '')).trim()
          }

          const manifestById = new Map()
          const itemRe = /<item\b([^>]*)\/?>/gi
          let im
          while ((im = itemRe.exec(opfXml)) !== null) {
            const attrs = parseXmlAttrs(im[1] || '')
            if (attrs.id && attrs.href) {
              manifestById.set(attrs.id, {
                href: attrs.href,
                mediaType: String(attrs['media-type'] || '').toLowerCase(),
                properties: String(attrs.properties || '').toLowerCase(),
              })
            }
          }

          const allSpineRefs = []
          const refRe = /<itemref\b([^>]*)\/?>/gi
          let srm
          while ((srm = refRe.exec(opfXml)) !== null) {
            const attrs = parseXmlAttrs(srm[1] || '')
            if (attrs.idref) {
              allSpineRefs.push({
                idref: attrs.idref,
                linear: String(attrs.linear || 'yes').toLowerCase(),
              })
            }
          }

          const primaryRefs = allSpineRefs.some((r) => r.linear !== 'no')
            ? allSpineRefs.filter((r) => r.linear !== 'no')
            : allSpineRefs

          const resolved = []
          const seenPaths = new Set()
          const BOILERPLATE_IDS = new Set(['cover', 'toc', 'nav', 'titlepage', 'copyright', 'colophon'])
          for (const ref of primaryRefs) {
            const item = manifestById.get(ref.idref)
            if (!item) continue
            const targetPath = resolveZipRelativePath(opfDir, item.href)
            if (!targetPath || /\.(?:ncx|opf)$/i.test(targetPath)) continue
            const isHtml = item.mediaType.includes('html') || item.mediaType.includes('xhtml') || /\.(?:xhtml|html|htm)$/i.test(targetPath)
            if (!isHtml) continue
            const entry = findEntry(targetPath)
            if (!entry || seenPaths.has(entry.name)) continue
            seenPaths.add(entry.name)
            const props = item.properties.split(/\s+/).filter(Boolean)
            const isNav = props.includes('nav')
            const isBoilerplate = BOILERPLATE_IDS.has(ref.idref.toLowerCase())
            resolved.push({ entry, skipCandidate: isNav || isBoilerplate })
          }
          const nonSkip = resolved.filter((r) => !r.skipCandidate)
          chapters = (nonSkip.length ? nonSkip : resolved).map((r) => r.entry)
        } catch {
          chapters = []
        }
      }

      if (!chapters.length) {
        chapters = entries
          .filter((en) => /\.(?:xhtml|html|htm)$/i.test(en.name) && !/^__MACOSX\//i.test(en.name) && !/^META-INF\//i.test(en.name))
          .sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }))
      }

      if (!chapters.length) {
        throw new Error('EPUB 檔案中找不到可讀取的章節文本')
      }

      let drmMatchedCount = 0
      const readableChapters = chapters.filter((ch) => {
        if (drmEncryptedPaths.has(ch.name.toLowerCase())) {
          drmMatchedCount += 1
          return false
        }
        return true
      })
      if (drmMatchedCount > 0 && readableChapters.length === 0) {
        throw new Error('此 EPUB 檔案受 DRM 加密保護，無法直接讀取正文（請使用無 DRM 版本或先轉存為 .txt）')
      }

      const MAX_HTML_BYTES = 40 * 1024 * 1024
      const MAX_TEXT_CHARS = 15_000_000
      let totalHtmlBytes = 0
      let totalTextChars = 0
      const textChunks = []
      let extractedChapters = 0

      for (const ch of readableChapters) {
        if (totalHtmlBytes >= MAX_HTML_BYTES || totalTextChars >= MAX_TEXT_CHARS) break
        try {
          const rawBytes = await readZipEntryBytes(bytes, view, ch)
          totalHtmlBytes += rawBytes.byteLength
          const html = decodeNovelBuffer(rawBytes)
          const txt = htmlToNovelText(html)
          if (txt) {
            textChunks.push(txt)
            totalTextChars += txt.length
            extractedChapters += 1
          }
        } catch {
          // 單一非關鍵章節解壓異常時跳過，避免整本書中斷
        }
      }

      const text = textChunks.join('\n\n')
      if (!text.trim() && drmEncryptedPaths.size > 0) {
        throw new Error('此 EPUB 檔案受 DRM 加密保護，無法直接讀取正文（請使用無 DRM 版本或先轉存為 .txt）')
      }
      return { text, title, chapterCount: extractedChapters || readableChapters.length }
    }

    const BROWSER_CHAPTER_RE = /^(?:第[一二三四五六七八九十百千萬\d]+[章回節卷部集篇]|Chapter\s+\d+|序章|楔子|尾聲|後記|番外)[^\n]{0,40}$/i
    const BROWSER_DIRTY_TRANS_RE = /(?:譯者注|译者注|譯註|译注|譯按|译按|校對註|校对注|掃圖|扫图|錄入|录入|修圖|修图|轉載請註明|转载请注明出处|僅供試閱|仅供试阅|【[^】]{0,16}(?:譯者|译者|校對|校对|吐槽|潤色|润色|編註|编注|註解|注解|注|註)[^】]{0,16}】|(?:^|\s)(?:注|註)[：:]\s*\S)/
    const BROWSER_DIRTY_META_RE = /(?:https?:\/\/|www\.|ISBN\s*[\d-]{8,}|Copyright|All Rights Reserved|\.epub|\.txt)/i
    const BROWSER_DIRTY_OCR_RE = /(?:\uFFFD+|[^\u4e00-\u9fffA-Za-z0-9\s，。！？；：、…—「」『』“”‘’（）()《》〈〉【】\[\].,!?;:'"~\-·]{2,})/
    const BROWSER_LOGIC_RE = /(?:不過|然而|但是|因此|所以|也就是說|換句話說|雖然|儘管|事實上|實際上|相較之下|反之|換言之|不僅如此|更重要的是|即便如此|無論如何|既然如此|只不過|話雖如此|不過話說回來|也就是|簡而言之|總而言之)/g

    function isBrowserDialogueLine(l) {
      return /^[「『“"‘']/.test(l) || /[」』”"]\s*$/.test(l)
    }
    function mergeSoftWrappedNarrationInBrowser(rawText) {
      const src = String(rawText || '').replace(/\r\n?/g, '\n')
      if (!src.trim()) return ''
      const lines = src.split('\n').map((l) => l.trim()).filter(Boolean)
      const out = []
      const termPunctRe = /[。！？!?…」』”"：:；;】）)]$/
      const startNoMergeRe = /^(?:[「『“"‘'【\[\-=*#]|第[一二三四五六七八九十百千萬\d]+[章回節卷部集篇]|Chapter\s+\d+|序章|楔子|尾聲|後記|番外)/i
      for (const line of lines) {
        if (out.length === 0) {
          out.push(line)
          continue
        }
        const prev = out[out.length - 1]
        if (!BROWSER_CHAPTER_RE.test(prev) && !isBrowserDialogueLine(prev) && !isBrowserDialogueLine(line) && !startNoMergeRe.test(line) && !termPunctRe.test(prev)) {
          const asciiJoin = /[A-Za-z0-9]$/.test(prev) && /^[A-Za-z0-9]/.test(line)
          out[out.length - 1] = `${prev}${asciiJoin ? ' ' : ''}${line}`
        } else {
          out.push(line)
        }
      }
      return out.join('\n')
    }
    function sliceTextBySampleRangeInBrowser(rawText, sampleRange) {
      const src = String(rawText || '').replace(/\r\n?/g, '\n').trim()
      if (!src) return ''
      const range = sampleRange === 'opening_15' || sampleRange === 'early_30' ? sampleRange : 'full'
      if (range === 'full') return src
      const frac = range === 'opening_15' ? 0.15 : 0.30
      const minFloor = range === 'opening_15' ? 12000 : 15000
      const targetLen = Math.max(Math.min(src.length, minFloor), Math.floor(src.length * frac))
      if (targetLen >= src.length) return src
      let cut = targetLen
      const nl = src.indexOf('\n', cut)
      if (nl >= 0 && nl - cut < 600) cut = nl
      return src.slice(0, cut).trim()
    }
    function isDirtyAnchorSegmentInBrowser(text) {
      const s = String(text || '').trim()
      if (!s) return true
      const body = s.replace(/^\[[\u4e00-\u9fff／/]{2,8}\]\s*/, '').trim()
      if (!body) return true
      if (BROWSER_DIRTY_TRANS_RE.test(body) || BROWSER_DIRTY_META_RE.test(body) || BROWSER_DIRTY_OCR_RE.test(body)) return true
      if (/^\[[^\]\n]{1,120}\]/.test(body) || /\[[^\]\n]{1,120}[。！？!?…，,]\]/.test(body)) return true
      if (/^[^「『“"]*[」』”"]/.test(body) || /^[，、；。！？]/.test(body)) return true
      for (const [open, close] of [['「', '」'], ['『', '』'], ['“', '”'], ['（', '）'], ['【', '】']]) {
        if ((body.split(open).length - 1) !== (body.split(close).length - 1)) return true
      }
      return false
    }

    function rankFrequentCharactersInBrowser(src, options = {}) {
      const fullSrc = String(src || '').replace(/\r\n?/g, '\n').trim()
      if (!fullSrc) return { block: '', count: 0 }
      src = sliceTextBySampleRangeInBrowser(fullSrc, options?.sampleRange || 'full')
      if (!src) return { block: '', count: 0 }
      const maxCandidates = Math.max(1, Math.min(40, Number(options.maxCandidates) || 36))
      const knownMap = new Map()
      for (const kn of Array.isArray(options.knownNames) ? options.knownNames : []) {
        const clean = String(kn || '').trim()
        if (clean.length >= 2) knownMap.set(clean.toLowerCase(), clean)
      }
      const NON_NAMES = new Set([
        '眾人', '众人', '大家', '旁人', '來人', '来人', '對方', '对方', '兩人', '两人', '二人', '三人', '四人', '五人', '幾人', '几人', '數人', '数人',
        '聲音', '声音', '語氣', '语气', '神色', '表情', '眼神', '目光', '心裡', '心里', '心中', '心頭', '心头', '內心', '内心',
        '忽然', '突然', '連忙', '连忙', '趕緊', '赶紧', '急忙', '不禁', '頓時', '顿时', '片刻', '隨即', '随即', '接著', '接着', '然後', '然后', '於是', '于是',
        '此時', '此时', '這時', '这时', '那時', '那时', '當時', '当时', '現在', '现在', '剛才', '刚才', '剛剛', '刚刚',
        '不過', '不过', '然而', '可是', '但是', '雖然', '虽然', '如果', '畢竟', '毕竟', '其實', '其实', '原來', '原来',
        '果然', '顯然', '显然', '終於', '终于', '已經', '已经', '甚至', '幾乎', '几乎', '大概', '也許', '也许', '或許', '或许', '可能', '應該', '应该', '必須', '必须',
        '回答', '回應', '回应', '解釋', '解释', '補充', '补充', '確認', '确认', '說明', '说明', '報告', '报告', '提醒', '警告', '勸說', '劝说', '安慰', '搭話', '搭话', '答話', '答话',
        '因為', '因爲', '因为', '所以', '雖然', '虽然', '但是', '於是', '于是',
        '不用', '不必', '不要', '不能', '不會', '不会', '不敢', '不想', '不是', '並非', '并非', '沒有', '没有', '無法', '无法', '不知', '不解', '當然', '当然', '的確', '的确', '確實', '確實',
        '總之', '总之', '反正', '實際', '实际', '完全', '根本', '簡直', '简直', '結果', '结果', '最後', '最后', '時間', '时间', '問題', '问题', '事情', '情況', '情况', '世界', '地方',
        '學校', '学校', '學院', '学院', '魔法', '術式', '术式', '系統', '系统',
        '話音', '话音', '說罷', '说罢', '說完', '说完', '聽罷', '听罢', '聽完', '听完', '聞言', '闻言', '見狀', '见状',
        '抬頭', '抬头', '低頭', '低头', '轉頭', '转头', '回頭', '回头', '轉身', '转身', '起身', '點頭', '点头', '搖頭', '摇头', '皺眉', '皱眉', '挑眉',
        '冷笑', '微笑', '輕笑', '轻笑', '苦笑', '大笑', '一笑', '乾笑', '干笑', '嘆氣', '叹气', '嘆息', '叹息', '開口', '开口',
        '低聲', '低声', '輕聲', '轻声', '沉聲', '沉声', '大聲', '大声', '小聲', '小声',
        '淡淡', '冷冷', '緩緩', '缓缓', '慢慢', '輕輕', '轻轻', '微微', '靜靜', '静静', '默默', '暗暗',
        '一個', '一个', '兩個', '两个', '幾個', '几个', '一些', '一點', '一点', '一聲', '一声', '一句', '一旁', '一邊', '一边', '一起', '一下', '一次', '一時', '一时',
        '身後', '身后', '身旁', '身邊', '身边', '眼前', '面前', '耳邊', '耳边', '口中', '嘴裡', '嘴里', '手中', '手裡', '手里',
        '心道', '暗道', '自語', '自语', '低語', '低语', '喃喃',
        '少年', '少女', '男子', '女子', '男人', '女人', '老人', '老者', '青年', '中年', '女孩', '男孩', '女生', '男生', '孩子', '小孩', '女性', '男性', '人物', '人類', '人类',
        '哥哥', '姐姐', '姊姊', '弟弟', '妹妹', '兄長', '兄长', '父親', '父亲', '母親', '母亲', '爸爸', '媽媽', '妈妈', '爺爺', '爷爷', '奶奶', '叔父', '伯父', '姑母', '阿姨',
        '黑衣', '白衣', '青衣', '紅衣', '红衣', '侍女', '丫鬟', '小廝', '小厮', '夥計', '伙计', '掌櫃', '掌柜',
        '路人', '弟子', '護衛', '护卫', '侍衛', '侍卫', '士兵', '管家', '僕人', '仆人', '學生', '学生', '前輩', '前辈', '學長', '学长', '學姊', '学姐', '學妹', '学妹', '學弟', '学弟',
        '長老', '长老', '宗主', '家主', '門主', '门主', '當家', '当家', '師父', '师父', '師尊', '师尊', '老師', '老师', '同學', '同学', '教授', '博士', '醫師', '医生',
        '會長', '会长', '副會', '委員', '委员', '部長', '部长', '隊長', '队长', '教練', '教练', '記者', '记者', '解說', '解说', '主持人', '少佐', '中佐', '大佐', '將軍', '将军', '司令', '警官',
        '敵人', '敌人', '對手', '对手', '同伴', '夥伴', '伙伴', '朋友', '將來', '将来', '將近', '将近', '將要', '将要',
        '店員', '店员', '服務生', '服务生', '服務員', '服务员', '老闆', '老板', '老闆娘', '老板娘', '司機', '司机', '守衛', '守卫', '保鑣', '保镖',
        '警衛', '警卫', '護士', '护士', '班長', '班长', '男聲', '男声', '女聲', '女声', '陌生人', '中年人', '年輕人', '年轻人', '老頭', '老头',
        '大叔', '大媽', '大妈', '小二', '店小二', '車夫', '车夫', '門衛', '门卫', '侍從', '侍从', '女僕', '女仆', '雜役', '杂役', '長官', '长官',
        '自己', '本身', '彼此', '互相', '雙方', '双方', '他們', '他们', '她們', '她们', '我們', '我们', '你們', '你们',
      ])
      const EN_STOP = new Set([
        'THE', 'AND', 'FOR', 'WITH', 'FROM', 'THAT', 'THIS', 'YOU', 'YOUR', 'NOT', 'ARE', 'WAS', 'WERE',
        'WILL', 'MUST', 'NEVER', 'ALWAYS', 'ONLY', 'WHEN', 'WHERE', 'WHAT', 'WHO', 'HOW', 'WHY',
        'NOTE', 'RULE', 'SYSTEM', 'USER', 'PROMPT', 'HTML', 'CSS', 'JSON', 'XML', 'AI', 'LLM', 'NPC',
      ])
      const PARTICLE_RE = /[我你他她它咱誰谁這这那每各某什怎哪的了著着過过是在和與与及或把被讓让給给對对於于其所以但而卻却只便就才又還还很太最更都已沒没]/
      const NUM_MEASURE_RE = /^[一二三四五六七八九十百千萬兩半][個个位名種种次聲声句步番些點点下邊边旁時时分秒年月日歲岁天百千萬万億亿同起直定般切]/
      const LEAD_RE = /^[兩两半每各幾几多最更太很卻却又也還还再忽突趕赶急微輕轻淡緩缓慢靜静默暗說说問问笑喊叫罵骂嘆叹看盯望聽听雖虽因爲為]/
      const TRAIL_RE = /[說说道問问笑喊叫罵骂嘆叹看盯望聽听話话走跑站坐躺起落推拉伸抬低轉转回點点搖摇皺皱咬抿哼咳喘哭怒驚惊愣怔頓顿停忙急輕轻冷淡慢緩缓靜静默暗連连趕赶忽突]$/
      const isValid = (raw) => {
        const w = String(raw || '').trim()
        if (!w || w.length < 2) return ''
        const knownHit = knownMap.get(w.toLowerCase())
        if (knownHit) return knownHit
        if (/^[A-Za-z]/.test(w)) {
          if (!/^[A-Z][a-zA-Z'-]{1,18}$/.test(w)) return ''
          return EN_STOP.has(w.toUpperCase()) ? '' : w
        }
        if (!/^[\u4e00-\u9fff]{2,5}$/.test(w)) return ''
        if (NON_NAMES.has(w) || PARTICLE_RE.test(w) || NUM_MEASURE_RE.test(w) || LEAD_RE.test(w) || TRAIL_RE.test(w)) return ''
        return w
      }
      const chunks = []
      if (src.length < 3000) {
        chunks.push({ segIdx: 0, text: src })
      } else if (src.length <= 600000) {
        const numSegs = Math.min(12, Math.max(2, Math.floor(src.length / 600)))
        let cursor = 0
        for (let s = 0; s < numSegs && cursor < src.length; s++) {
          let end = s === numSegs - 1 ? src.length : Math.floor(((s + 1) / numSegs) * src.length)
          if (end < src.length) {
            const nl = src.indexOf('\n', end)
            if (nl >= 0 && nl - end < 500) end = nl + 1
          }
          if (end > cursor) {
            chunks.push({ segIdx: Math.min(11, Math.floor((s / numSegs) * 12)), text: src.slice(cursor, end) })
            cursor = end
          }
        }
      } else {
        for (let i = 0; i < 24; i++) {
          let start = Math.max(0, Math.min(src.length - 18000, Math.floor(src.length * (0.02 + (0.96 / 23) * i))))
          const nl = src.indexOf('\n', start)
          if (nl >= 0 && nl - start < 400) start = nl + 1
          chunks.push({ segIdx: Math.min(11, Math.floor((i / 24) * 12)), text: src.slice(start, start + 18000) })
        }
      }
      const VERBS = '冷笑道|微笑道|輕笑道|轻笑道|苦笑道|大笑道|笑道|低聲道|低声道|輕聲道|轻声道|沉聲道|沉声道|淡淡道|嘆道|叹道|問道|问道|說道|说道|喊道|哼道|應道|应道|回道|開口道|开口道|冷冷道|慢悠悠道|急道|怒道|叫道|罵道|骂道|嚷道|嘟囔道|咕噥道|咕哝道|反問道|反问道|追問道|追问道|插嘴道|接話道|接话道|點頭道|点头道|搖頭道|摇头道|皺眉道|皱眉道|挑眉道|嘆氣道|叹气道|開口說|开口说|低聲說|低声说|輕聲說|轻声说|笑著說|笑着说|冷冷說|冷冷说|淡淡說|淡淡说|忙說|忙说|急說|急说|說|说|道|問|问|答|回|喊|嚷|叫|罵|骂|喝|嘆|叹|哼|笑|嘟囔|咕噥|咕哝|反問|反问|追問|追问|插嘴|接話|接话|低聲|低声|輕聲|轻声|沉聲|沉声|開口|开口|提醒|打斷|打断|補了一句|补了一句|接了一句|回了一句|回答|回應|回应|解釋|解释|補充|补充'
      const PVERBS = '冷笑|微笑|輕笑|轻笑|苦笑|笑|低聲|低声|輕聲|轻声|沉聲|沉声|淡淡|冷冷|說|说|道|問|问|答|回|喊|嘆|叹|哼|開口|开口|回答|回應|回应|解釋|解释|補充|补充'
      const NAME_PAT = '([A-Z][a-zA-Z\'-]{1,18}|[\\u4e00-\\u9fff]{2,5}?)'
      const preRe = new RegExp(`(?:^|[\\n。！？!?…；;：:，,「」『』“”"\\s])${NAME_PAT}(?:${VERBS})[：:，,]?\\s*([「『“"][^」』”"\\n]{2,140}[」』”"])`, 'g')
      const postRe = new RegExp(`([「『“"][^」』”"\\n]{2,140}[」』”"])[ \\t]*${NAME_PAT}(?:${PVERBS})`, 'g')
      const colRe = new RegExp(`(?:^|\\n)\\s*${NAME_PAT}\\s*[：:]\\s*([「『“"][^」』”"\\n]{2,140}[」』”"])`, 'g')
      const crossNamePat = '([A-Z][a-zA-Z\'-]{1,18}|[\\u4e00-\\u9fff]{2,3})'
      const crossCues = '語氣|语气|也|則|则|卻|却|並|并|立刻|馬上|立即|連忙|连忙|微微|輕輕|轻轻|慢慢|冷冷|淡淡|笑著|笑着|苦笑|點頭|点头|搖頭|摇头|看著|看着|望著|望着|盯著|盯着|轉頭|转头|回頭|回头|低聲|低声|輕聲|轻声|開口|开口|回答|回應|回应|解釋|解释|補充|补充|反問|反问|追問|追问|說|说|問|问|道|笑|嘆|叹|哼|喊|叫|露|皺|皱|抿|蹙|對|对|向|朝'
      const crossPostRe = new RegExp(`([「『“"][^」』”"\\n]{2,140}[」』”"])\\n+[ \\t]*${crossNamePat}(?:${crossCues})(?![^\\n]*[「“"])`, 'g')
      const crossPreRe = new RegExp(`(?:^|\\n)[ \\t]*${crossNamePat}(?:${crossCues})[^。！？「“"\\n]{0,28}[。：:，,]?\\n+[ \\t]*([「『“"][^」』”"\\n]{2,140}[」』”"])`, 'g')
      const stats = new Map()
      const isInfoQuote = (q) => {
        const core = String(q || '').replace(/[\s「」『』“”"…—，、；：。！？,.!?]/g, '')
        return core.length >= 8 && core.length <= 85
      }
      const hit = (rawName, quote, segIdx, isDirect = false) => {
        const name = isValid(rawName)
        if (!name) return
        if (!stats.has(name)) stats.set(name, { name, dialogueCount: 0, segs: new Set(), directSamples: [], samples: [], shortSamples: [], sampleSegs: new Set() })
        const e = stats.get(name)
        e.dialogueCount += 1
        e.segs.add(segIdx)
        const q = String(quote || '').replace(/\s+/g, ' ').trim().slice(0, 100)
        if (!q) return
        if (isInfoQuote(q)) {
          if (isDirect && e.directSamples.length < 6 && !e.directSamples.includes(q)) e.directSamples.push(q)
          if (e.samples.length < 6 && !e.samples.includes(q) && (e.samples.length === 0 || !e.sampleSegs.has(segIdx))) {
            e.samples.push(q)
            e.sampleSegs.add(segIdx)
          }
        } else if (e.shortSamples.length < 2 && !e.shortSamples.includes(q)) {
          e.shortSamples.push(q)
        }
      }
      for (const ch of chunks) {
        let m
        preRe.lastIndex = 0
        while ((m = preRe.exec(ch.text)) !== null) hit(m[1], m[2], ch.segIdx, true)
        postRe.lastIndex = 0
        while ((m = postRe.exec(ch.text)) !== null) hit(m[2], m[1], ch.segIdx, true)
        colRe.lastIndex = 0
        while ((m = colRe.exec(ch.text)) !== null) hit(m[1], m[2], ch.segIdx, true)
        crossPostRe.lastIndex = 0
        while ((m = crossPostRe.exec(ch.text)) !== null) hit(m[2], m[1], ch.segIdx, false)
        crossPreRe.lastIndex = 0
        while ((m = crossPreRe.exec(ch.text)) !== null) hit(m[1], m[2], ch.segIdx, false)
      }
      for (const ch of chunks) {
        for (const [re, ni, qi, isDirect] of [[preRe, 1, 2, true], [postRe, 2, 1, true], [crossPostRe, 2, 1, false], [crossPreRe, 1, 2, false]]) {
          re.lastIndex = 0
          let m
          while ((m = re.exec(ch.text)) !== null) {
            const nm = isValid(m[ni])
            if (!nm) continue
            const ent = stats.get(nm)
            if (!ent || ent.samples.length >= 6) continue
            const q = String(m[qi] || '').replace(/\s+/g, ' ').trim().slice(0, 100)
            if (q && isInfoQuote(q)) {
              if (isDirect && ent.directSamples.length < 6 && !ent.directSamples.includes(q)) ent.directSamples.push(q)
              if (!ent.samples.includes(q)) ent.samples.push(q)
            }
          }
        }
      }
      const mergeSmps = (target, donor) => {
        for (const smp of (donor.directSamples || [])) if (target.directSamples.length < 6 && !target.directSamples.includes(smp)) target.directSamples.push(smp)
        for (const smp of donor.samples) if (target.samples.length < 6 && !target.samples.includes(smp)) target.samples.push(smp)
        for (const smp of donor.shortSamples) if (target.shortSamples.length < 2 && !target.shortSamples.includes(smp)) target.shortSamples.push(smp)
      }
      for (const [nm, ent] of Array.from(stats.entries())) {
        if (!/^[\u4e00-\u9fff]{3,5}$/.test(nm) || !/[也則则卻却]$/.test(nm)) continue
        const base = stats.get(nm.slice(0, -1))
        if (!base) continue
        base.dialogueCount += ent.dialogueCount
        for (const s of ent.segs) base.segs.add(s)
        mergeSmps(base, ent)
        stats.delete(nm)
      }
      const cjkLong = Array.from(stats.values()).filter((e) => /^[\u4e00-\u9fff]{3,5}$/.test(e.name)).sort((a, b) => b.name.length - a.name.length || b.dialogueCount - a.dialogueCount)
      const cjkShort = Array.from(stats.values()).filter((e) => /^[\u4e00-\u9fff]{2}$/.test(e.name))
      for (const sh of cjkShort) {
        const parent = cjkLong.find((lg) => lg.name.includes(sh.name) && lg.dialogueCount >= Math.max(2, sh.dialogueCount * 0.25))
        if (!parent) continue
        parent.dialogueCount += sh.dialogueCount
        for (const s of sh.segs) parent.segs.add(s)
        mergeSmps(parent, sh)
        stats.delete(sh.name)
      }
      const prelimAll = Array.from(stats.values()).sort((a, b) => b.segs.size - a.segs.size || b.dialogueCount - a.dialogueCount)
      const prelim = prelimAll.slice(0, 64)
      for (const item of prelimAll.slice(64)) {
        if (knownMap.has(item.name.toLowerCase()) && item.dialogueCount >= 1) prelim.push(item)
      }
      const isLong = src.length >= 6000
      const isVeryLong = src.length >= 15000
      const ranked = []
      for (const item of prelim) {
        const esc = item.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
        const re = /^[A-Za-z]/.test(item.name) ? new RegExp(`(?<![A-Za-z0-9])${esc}(?![A-Za-z0-9])`, 'g') : new RegExp(esc, 'g')
        let mentionCount = 0
        const spreadSegs = new Set(item.segs)
        for (const ch of chunks) {
          const mm = ch.text.match(re)
          if (mm && mm.length) {
            mentionCount += mm.length
            spreadSegs.add(ch.segIdx)
          }
        }
        const spreadCount = spreadSegs.size
        const isCardKnown = knownMap.has(item.name.toLowerCase())
        if (isLong && !isCardKnown && !(item.dialogueCount >= 2 || (item.dialogueCount >= 1 && mentionCount >= 6 && spreadCount >= 2))) continue
        if (isVeryLong && !isCardKnown && spreadCount <= 1 && item.dialogueCount < 8) continue
        const singlePenalty = (isVeryLong && spreadCount <= 1 && !isCardKnown) ? 0.35 : 1.0
        const spreadBonus = spreadCount >= 3 ? spreadCount * 22 : spreadCount * 10
        const cardBonus = isCardKnown ? 120 : 0
        const score = Math.round((item.dialogueCount * 3 + Math.min(mentionCount, item.dialogueCount * 5 + 45) + spreadBonus) * singlePenalty + cardBonus)
        const prioritizedSamples = [...new Set([...(item.directSamples || []), ...item.samples])]
        const finalSamples = prioritizedSamples.length > 0 ? prioritizedSamples.slice(0, 6) : item.shortSamples.slice(0, 2)
        ranked.push({ name: item.name, dialogueCount: item.dialogueCount, mentionCount, spreadCount, isCardKnown, score, samples: finalSamples })
      }
      ranked.sort((a, b) => b.score - a.score || b.spreadCount - a.spreadCount || b.dialogueCount - a.dialogueCount || b.mentionCount - a.mentionCount)
      const top = ranked.slice(0, maxCandidates)
      if (!top.length) return { block: '', count: 0 }
      const lines = ['【全書高頻出場角色排行與代表對白（依跨章節重要度＋卡片專名加權排序，請優先萃取核心角色並剔除路人 NPC）】']
      let len = lines[0].length
      for (let i = 0; i < top.length; i++) {
        const r = top[i]
        const badge = r.isCardKnown ? '[卡片角色] ' : ''
        const sp = r.samples.length ? `｜原話：${r.samples.slice(0, 6).join('／')}` : ''
        const line = `${i + 1}. ${badge}${r.name}（對話 ${r.dialogueCount} 次｜提及 ${r.mentionCount} 次｜跨 ${r.spreadCount}/12 區段）${sp}`
        if (len + line.length + 1 > 8800 && lines.length > 1) break
        lines.push(line)
        len += line.length + 1
      }
      return { block: lines.length > 1 ? lines.join('\n') : '', count: top.length }
    }

    const SCENE_META_8 = [
      { key: 'dialogue', tag: '對白交鋒' },
      { key: 'action', tag: '動作緊張' },
      { key: 'tension', tag: '心理張力' },
      { key: 'intimate', tag: '情感親密' },
      { key: 'atmosphere', tag: '環境氛圍' },
      { key: 'daily', tag: '日常過場' },
      { key: 'conflict', tag: '衝突對峙' },
      { key: 'monologue', tag: '獨白轉場' },
    ]
    const SCENE_TAG_ALIAS_MAP = {
      對白交鋒: 'dialogue', 对白交锋: 'dialogue',
      動作緊張: 'action', 动作紧张: 'action', 動作戰鬥: 'action', 动作战斗: 'action',
      心理張力: 'tension', 心理张力: 'tension', 心理暗湧: 'tension', 心理暗涌: 'tension',
      情感親密: 'intimate', 情感亲密: 'intimate', 情感互動: 'intimate', 情感互动: 'intimate',
      環境氛圍: 'atmosphere', 环境氛围: 'atmosphere', 環境描寫: 'atmosphere', 环境描写: 'atmosphere',
      日常過場: 'daily', 日常过场: 'daily',
      衝突對峙: 'conflict', 冲突对峙: 'conflict',
      獨白轉場: 'monologue', 独白转场: 'monologue', '獨白／敘事轉場': 'monologue', '独白／叙事转场': 'monologue', 敘事轉場: 'monologue', 叙事转场: 'monologue',
    }
    const countClientAnchorsByScene = (rawAnchorsText = '') => {
      const counts = Object.fromEntries(SCENE_META_8.map((x) => [x.key, 0]))
      const blocks = String(rawAnchorsText || '').split(/\n\s*---\s*\n|\n\s*===\s*\n/).map((b) => b.trim()).filter((b) => b.length >= 20)
      for (const b of blocks) {
        const m = b.match(/^\[([^\]]{2,10})\]/)
        const k = (m && SCENE_TAG_ALIAS_MAP[m[1]]) || 'daily'
        counts[k] = (counts[k] || 0) + 1
      }
      return { total: blocks.length, counts }
    }
    const countClientVoicesStats = (rawVoicesText = '') => {
      const lines = String(rawVoicesText || '').split(/\r?\n/).map((l) => l.trim()).filter((l) => l && !l.startsWith('#') && !l.startsWith('//'))
      let withSamples = 0
      for (const l of lines) {
        if (/(?:例句|台詞|台词|samples?)\s*[=：:]/i.test(l)) withSamples += 1
      }
      return { total: lines.length, withSamples }
    }

    function extractStyleAnchorsInBrowser(rawText, optOrMax = 6) {
      const fullSrc = String(rawText || '').replace(/\r\n?/g, '\n').trim()
      if (!fullSrc) return []
      const asPool = optOrMax && typeof optOrMax === 'object'
      const sampleRange = asPool && (optOrMax.sampleRange === 'opening_15' || optOrMax.sampleRange === 'early_30')
        ? optOrMax.sampleRange
        : 'full'
      const statsOut = asPool && optOrMax.statsOut && typeof optOrMax.statsOut === 'object' ? optOrMax.statsOut : null
      const src = sliceTextBySampleRangeInBrowser(fullSrc, sampleRange)
      if (!src) return []
      const perScene = asPool ? Math.max(2, Math.min(12, Number(optOrMax.perScene) || 8)) : 4
      const limit = asPool ? Math.max(8, Math.min(80, Number(optOrMax.maxTotal) || 64)) : Math.max(1, Math.min(32, Number(optOrMax) || 6))
      const SCENE_TAG = Object.fromEntries(SCENE_META_8.map((x) => [x.key, x.tag]))
      const ACT_RE = /撲|扑|踹|撞|閃避|闪避|揮|挥|砸|扣住|抽出|衝|冲|抓起|逼近|翻身|甩開|甩开|刺|劈|截住|壓制|压制|掀翻|搶先|抢先|升空|發動|发动|啟動|启动|釋放|释放|展開|展开|射出|斬|斩|擊|击|擋|挡|格擋|格挡|防禦|防御|反擊|反击|突進|突进|加速|急停|躍起|跃起|翻滾|翻滚|爆裂|轟|轰|震盪|震荡|凍結|冻结|燃燒|燃烧|分解|瞄準|瞄准|扣下|扳機|扳机|拔出|疾馳|疾驰|飛射|飞射|衝擊|冲击|彈開|弹开|劈開|劈开|擊碎|击碎|逼退|切斷|切断|襲來|袭来/g
      const TEN_RE = /冷笑|沉默|對峙|对峙|心頭|心头|不安|壓抑|压抑|暗處|暗处|陰影|阴影|僵住|試探|试探|威脅|威胁|警覺|警觉|凝重|遲疑|迟疑|寒意|屏息|盯著|盯着|思緒|思绪|合理化|動搖|动摇|戒備|戒备|警戒|殺意|杀意|敵意|敌意|緊張|紧张|焦躁|緊繃|紧绷|心悸|窒息|僵硬|凝視|凝视|審視|审视|猜忌|懷疑|怀疑|疑慮|疑虑|隱瞞|隐瞒|破綻|破绽|危機|危机|陷阱|算計|算计|陰謀|阴谋|暗流|沉重|寂靜|寂静|心跳|眉頭緊鎖|眉头紧锁/g
      const INT_RE = /擁抱|拥抱|抱住|抱緊|抱紧|貼近|贴近|體溫|体温|耳畔|耳邊|耳边|輕撫|轻抚|親吻|亲吻|吻住|臉紅|脸红|泛紅|泛红|耳根|發燙|发烫|悸動|悸动|依偎|掌心相貼|牽手|牵手|握住手|十指|低聲哄|低声哄|溫柔|温柔|靠在肩|懷裡|怀里|曖昧|暧昧|羞澀|羞涩/g
      const ATM_RE = /月色|夜色|雨霧|雨雾|細雨|细雨|微風|微风|斜陽|斜阳|夕陽|夕阳|暮色|晨曦|黎明|燭火|烛火|燈影|灯影|青石|長廊|长廊|樹影|树影|氣味|气味|潮氣|潮气|薄霧|薄雾|落葉|落叶|星光|窗欞|窗棂|霓虹|巷口|煙雨|烟雨|寒風|寒风|雨聲|雨声|鐘聲|钟声|雪花|霓光|光斑|斑駁|斑驳|寂寥|簷下|檐下/g
      const CON_RE = /質問|质问|冷斥|反駁|反驳|怒斥|撕破臉|撕破脸|逼問|逼问|威脅|威胁|對峙|对峙|針鋒相對|针锋相对|劍拔弩張|剑拔弩张|拍案|翻臉|翻脸|打斷|打断|斥責|斥责|揭穿|交涉|壓迫|压迫|討價還價|讨价还价|冷哼|厲聲|厉声|咬牙|怒意|爭執|争执|詰問|诘问|怒目|呵斥/g
      const MON_RE = /回想起|想起|思忖|暗想|自語|自语|心裡明白|心里明白|這才想起|这才想起|恍惚間|恍惚间|記憶裡|记忆里|歲月|岁月|往事|思緒|思绪|獨自|独自|良久|怔怔|沉思|過往|过往|那些年|曾經|曾经|盤算|盘算|暗自|獨處|独处|久久|恍神|思索/g
      const CHAP_RE = /^(?:第[一二三四五六七八九十百千萬\d]+[章回節卷部集篇]|Chapter\s+\d+|序章|楔子|尾聲|後記|番外|===|簡介|角色介紹)[^\n]{0,40}$/i
      const isDial = (l) => /^[「『“"‘']/.test(l) || /[」』”"]\s*$/.test(l)
      const classify = (txt) => {
        const lines = txt.split('\n').map((l) => l.trim()).filter(Boolean)
        const dialLines = lines.filter(isDial).length
        const spokenSegments = (txt.match(/[「“"][^」”"\n]{5,}[」”"]|^[『][^』\n]{5,}[』]/gm) || []).length
        const hanzi = (txt.match(/[\u4e00-\u9fff]/g) || []).length
        const aH = new Set(txt.match(ACT_RE) || []).size
        const tH = new Set(txt.match(TEN_RE) || []).size
        const iH = new Set(txt.match(INT_RE) || []).size
        const atmH = new Set(txt.match(ATM_RE) || []).size
        const cH = new Set(txt.match(CON_RE) || []).size
        const mH = new Set(txt.match(MON_RE) || []).size
        if ((lines.length && (dialLines / lines.length) >= 0.45) || (spokenSegments >= 2 && hanzi <= 260)) {
          if (cH >= 2 || (cH >= 1 && tH >= 2)) return 'conflict'
          if (iH >= 2) return 'intimate'
          return 'dialogue'
        }
        if (aH >= 2) return 'action'
        if (cH >= 2) return 'conflict'
        if (iH >= 2) return 'intimate'
        if (tH >= 2) return 'tension'
        if (atmH >= 3) return 'atmosphere'
        if (mH >= 2) return 'monologue'
        return 'daily'
      }
      const isBal = (t) => (t.match(/「/g) || []).length === (t.match(/」/g) || []).length
        && (t.match(/『/g) || []).length === (t.match(/』/g) || []).length
        && (t.match(/“/g) || []).length === (t.match(/”/g) || []).length
      const chunks = []
      if (src.length > 120000) {
        const winCount = src.length > 400000 ? 32 : 24
        for (let i = 0; i < winCount; i++) {
          let start = Math.max(0, Math.min(src.length - 18000, Math.floor(src.length * (0.02 + (0.96 / (winCount - 1)) * i))))
          const nl = src.indexOf('\n', start)
          if (nl >= 0 && nl - start < 400) start = nl + 1
          chunks.push({ segIdx: i, text: src.slice(start, start + 18000) })
        }
      } else {
        chunks.push({ segIdx: 0, text: src })
      }
      const strengthOf = (p, scene, q) => {
        if (scene === 'action') return new Set(p.match(ACT_RE) || []).size
        if (scene === 'conflict') return new Set(p.match(CON_RE) || []).size * 2 + new Set(p.match(TEN_RE) || []).size
        if (scene === 'intimate') return new Set(p.match(INT_RE) || []).size * 2
        if (scene === 'atmosphere') return new Set(p.match(ATM_RE) || []).size
        if (scene === 'monologue') return new Set(p.match(MON_RE) || []).size * 2
        if (scene === 'tension') return new Set(p.match(TEN_RE) || []).size
        if (scene === 'dialogue') return q
        return 0
      }
      const collect = (minLen, maxLen) => {
        const out = []
        for (const ch of chunks) {
          const mergedChunk = mergeSoftWrappedNarrationInBrowser(ch.text)
          const paras = mergedChunk
            .split(/\n+/)
            .map((p) => p.trim())
            .filter((p) => p && !CHAP_RE.test(p) && !/(?:求月票|求推薦|加更|作者的話)/.test(p) && !/^(?:【客觀語言指紋|---\s*採樣片段|===|角色介紹|簡介)/.test(p))
          for (const p of paras) {
            const len = p.replace(/\s+/g, '').length
            if (len < minLen || len > maxLen) continue
            if (isDirtyAnchorSegmentInBrowser(p)) {
              if (statsOut) statsOut.filteredDirtyCount = (statsOut.filteredDirtyCount || 0) + 1
              continue
            }
            const scene = classify(p)
            const q = (p.match(/[「“"][^」”"\n]{5,}[」”"]/g) || []).length
            out.push({ scene, segIdx: ch.segIdx, text: p, score: strengthOf(p, scene, q) * 30 - Math.abs(len - 135) })
          }
          for (let i = 0; i < paras.length; i++) {
            const first = paras[i]
            if (!/^[「『“"]/.test(first)) continue
            const buf = [first]
            let len = first.replace(/\s+/g, '').length
            let dCount = 1
            let j = i + 1
            while (j < paras.length && buf.length < 6 && len < 240) {
              const nxt = paras[j]
              const nLen = nxt.replace(/\s+/g, '').length
              if (len + nLen > 270) break
              const isD = isDial(nxt)
              if (!isD && (dCount >= 2 || nLen > 75)) break
              buf.push(nxt)
              len += nLen
              if (isD) dCount += 1
              j += 1
              if (dCount >= 2 && len >= 85 && len <= 240 && isD && /[」』”"]$/.test(nxt)) break
            }
            if (dCount >= 2 && len >= Math.max(45, minLen) && len <= 270 && /[」』”"。！？…]$/.test(buf[buf.length - 1])) {
              const joined = buf.join('\n')
              if (!isBal(joined)) continue
              if (isDirtyAnchorSegmentInBrowser(joined)) {
                if (statsOut) statsOut.filteredDirtyCount = (statsOut.filteredDirtyCount || 0) + 1
                continue
              }
              const sc = classify(joined)
              const resolved = (sc === 'conflict' || sc === 'intimate') ? sc : 'dialogue'
              out.push({ scene: resolved, segIdx: ch.segIdx, text: joined, score: 90 + dCount * 25 + (resolved !== 'dialogue' ? 20 : 0) - Math.abs(len - 145) })
            }
          }
        }
        return out
      }
      let cands = collect(55, 280)
      if (cands.length < 4) cands = collect(35, 300)
      if (!cands.length) return []
      const buckets = Object.fromEntries(SCENE_META_8.map((x) => [x.key, []]))
      for (const c of cands) (buckets[c.scene] || buckets.daily).push(c)
      for (const k of Object.keys(buckets)) buckets[k].sort((a, b) => b.score - a.score)

      if (asPool) {
        const seenNorm = new Set()
        const pool = []
        for (const meta of SCENE_META_8) {
          const usedSegs = new Set()
          let cnt = 0
          for (const item of buckets[meta.key]) {
            if (cnt >= perScene) break
            const norm = item.text.replace(/\s+/g, '')
            if (seenNorm.has(norm) || (usedSegs.has(item.segIdx) && buckets[meta.key].length > perScene)) continue
            seenNorm.add(norm)
            usedSegs.add(item.segIdx)
            pool.push(item)
            cnt += 1
          }
          if (cnt < perScene) {
            for (const item of buckets[meta.key]) {
              if (cnt >= perScene) break
              const norm = item.text.replace(/\s+/g, '')
              if (seenNorm.has(norm)) continue
              seenNorm.add(norm)
              pool.push(item)
              cnt += 1
            }
          }
        }
        return pool.slice(0, limit).map((x, idx) => ({
          id: `A${String(idx + 1).padStart(2, '0')}`,
          scene: x.scene,
          tag: SCENE_TAG[x.scene] || '日常過場',
          text: `[${SCENE_TAG[x.scene] || '日常過場'}] ${x.text}`,
        }))
      }

      const picked = []
      const seen = new Set()
      const usedSegs = new Set()
      const order = ['dialogue', 'action', 'tension', 'daily', 'conflict', 'intimate', 'atmosphere', 'monologue']
      const rounds = Math.ceil(limit / order.length) + 1
      for (let r = 0; r < rounds && picked.length < limit; r++) {
        for (const targetScene of order) {
          if (picked.length >= limit) break
          const pool = buckets[targetScene] || []
          const chosen = pool.find((x) => !seen.has(x.text) && !usedSegs.has(x.segIdx)) || pool.find((x) => !seen.has(x.text))
          if (!chosen) continue
          seen.add(chosen.text)
          usedSegs.add(chosen.segIdx)
          picked.push(chosen)
        }
      }
      if (picked.length < limit) {
        for (const item of cands.slice().sort((a, b) => b.score - a.score)) {
          if (picked.length >= limit) break
          if (seen.has(item.text)) continue
          seen.add(item.text)
          picked.push(item)
        }
      }
      return picked.map((x) => `[${SCENE_TAG[x.scene] || '日常過場'}] ${x.text}`)
    }

    function sampleNovelInBrowser(rawText, options = {}) {
      const CHAPTER_RE = /^(?:第[一二三四五六七八九十百千萬\d]+[章回節卷部集篇]|Chapter\s+\d+|序章|楔子|尾聲|後記|番外)[^\n]{0,40}$/i
      const src = String(rawText || '').replace(/\r\n?/g, '\n').trim()
      const sampleRange = options?.sampleRange === 'opening_15' || options?.sampleRange === 'early_30' ? options.sampleRange : 'full'
      if (!src) return { totalChars: 0, rangeChars: 0, sampleRange, filteredDirtyCount: 0, statsSummary: '', previewText: '', characterCandidates: '', topCharacterCount: 0, preExtractedAnchors: [], preExtractedAnchorPool: [] }
      const totalChars = src.replace(/\s+/g, '').length
      const sampleSrc = sliceTextBySampleRangeInBrowser(src, sampleRange)
      const rangeChars = sampleSrc.replace(/\s+/g, '').length
      let scanText = sampleSrc
      if (sampleSrc.length > 120000) {
        const step = Math.floor(sampleSrc.length / 12)
        const blocks = []
        for (let i = 0; i < 12; i++) {
          const start = Math.min(sampleSrc.length - 8000, i * step)
          blocks.push(sampleSrc.slice(Math.max(0, start), Math.max(0, start) + 8000))
        }
        scanText = blocks.join('\n')
      }
      const mergedScan = mergeSoftWrappedNarrationInBrowser(scanText)
      const mergedLines = mergedScan.split('\n').map((l) => l.trim()).filter(Boolean).filter((l) => !CHAPTER_RE.test(l))
      const dialogueLines = mergedLines.filter(isBrowserDialogueLine)
      const narrationLines = mergedLines.filter((l) => !isBrowserDialogueLine(l))
      const dialogueRatio = mergedLines.length ? Math.round((dialogueLines.length / mergedLines.length) * 100) : 0
      const getLens = (t) => String(t || '').split(/[。！？!?\n]+/).map((s) => s.replace(/[\s「」『』“”"（）()《》…—，、；：,.]/g, '').length).filter((n) => n >= 2)
      const sentLens = getLens(scanText)
      const sentCount = sentLens.length
      const avgSentLen = sentCount ? Math.round((sentLens.reduce((a, b) => a + b, 0) / sentCount) * 10) / 10 : 0
      const shortSentRatio = sentCount ? Math.round((sentLens.filter((n) => n <= 15).length / sentCount) * 100) : 0
      const longSentRatio = sentCount ? Math.round((sentLens.filter((n) => n >= 50).length / sentCount) * 100) : 0
      const narrParaLens = (narrationLines.length ? narrationLines : mergedLines).map((l) => l.replace(/\s+/g, '').length).filter((n) => n > 0).sort((a, b) => a - b)
      const narrAvgParaLen = narrParaLens.length ? Math.round(narrParaLens.reduce((a, b) => a + b, 0) / narrParaLens.length) : 0
      const pAt = (p) => narrParaLens.length ? narrParaLens[Math.max(0, Math.min(narrParaLens.length - 1, Math.floor((narrParaLens.length - 1) * p)))] : 0
      const narrParaP25 = pAt(0.25)
      const narrParaP75 = pAt(0.75)
      const narrSentLens = getLens(narrationLines.join('\n'))
      const narrShortSentRatio = narrSentLens.length ? Math.round((narrSentLens.filter((n) => n <= 15).length / narrSentLens.length) * 100) : shortSentRatio
      const narrAvgParaSents = narrationLines.length ? Math.round((narrSentLens.length / narrationLines.length) * 10) / 10 : 0
      const dialSentLens = getLens(dialogueLines.join('\n'))
      const dialShortSentRatio = dialSentLens.length ? Math.round((dialSentLens.filter((n) => n <= 15).length / dialSentLens.length) * 100) : 0
      const scanChars = Math.max(1, scanText.replace(/\s+/g, '').length / 1000)
      const dashPer1k = Math.round((((scanText.match(/——|──/g) || []).length) / scanChars) * 10) / 10
      const ellipsisPer1k = Math.round((((scanText.match(/……|\.{3,}/g) || []).length) / scanChars) * 10) / 10
      const parensPer1k = Math.round((((scanText.match(/[（(][^）)\n]{1,40}[）)]/g) || []).length) / scanChars) * 10) / 10
      const logicConnPer1k = Math.round((((scanText.match(BROWSER_LOGIC_RE) || []).length) / scanChars) * 10) / 10
      const rangeLabel = sampleRange === 'opening_15' ? '·前15%開局' : (sampleRange === 'early_30' ? '·前30%' : '')
      const wanLabel = totalChars >= 10000 ? `約 ${(totalChars / 10000).toFixed(1)} 萬字${rangeLabel}` : `${totalChars} 字${rangeLabel}`
      const statsSummary = `【客觀語言指紋（${wanLabel}）】對話行佔比 ${dialogueRatio}%｜平均句長 ${avgSentLen} 字｜純敘事短句(<=15字) ${narrShortSentRatio}%（對白短句 ${dialShortSentRatio}%／全篇短句 ${shortSentRatio}%）｜純敘事段均 ${narrAvgParaSents} 句(${narrAvgParaLen}字，P25-P75:${narrParaP25}~${narrParaP75}字)｜全篇長句(>=50字) ${longSentRatio}%｜邏輯連接詞 ${logicConnPer1k}/千字｜破折號 ${dashPer1k}/千字｜省略號 ${ellipsisPer1k}/千字｜括號 ${parensPer1k}/千字`

      const anchorStats = { filteredDirtyCount: 0 }
      const charRank = options?.skipCharacterRanking
        ? { block: '', count: 0 }
        : rankFrequentCharactersInBrowser(sampleSrc, { maxCandidates: 36, knownNames: options?.knownNames || [], sampleRange: 'full' })
      const preExtractedAnchorPool = options?.skipRawAnchors
        ? []
        : extractStyleAnchorsInBrowser(sampleSrc, { perScene: 8, maxTotal: 64, sampleRange: 'full', statsOut: anchorStats })
      const preExtractedAnchors = preExtractedAnchorPool.slice(0, 24).map((x) => x.text)
      if (sampleSrc.length <= 11800) {
        return {
          totalChars,
          rangeChars,
          sampleRange,
          filteredDirtyCount: anchorStats.filteredDirtyCount,
          statsSummary,
          previewText: `${statsSummary}\n\n${sampleSrc}`,
          characterCandidates: charRank.block,
          topCharacterCount: charRank.count,
          preExtractedAnchors,
          preExtractedAnchorPool,
        }
      }
      const sliceCount = 8
      const perSlice = 1400
      const anchors = Array.from({ length: sliceCount }, (_, i) => 0.06 + (0.86 / (sliceCount - 1)) * i)
      const excerpts = []
      let prevEnd = 0
      for (let i = 0; i < anchors.length; i++) {
        const pct = Math.round(anchors[i] * 100)
        let cursor = Math.max(prevEnd + 80, Math.floor(sampleSrc.length * anchors[i]))
        if (cursor >= sampleSrc.length - 120) break
        const nl = sampleSrc.indexOf('\n', cursor)
        if (nl >= 0 && nl - cursor < 400) cursor = nl + 1
        const chunkLines = []
        let collected = 0
        while (cursor < sampleSrc.length && collected < perSlice) {
          const nextNl = sampleSrc.indexOf('\n', cursor)
          const end = nextNl >= 0 ? nextNl : sampleSrc.length
          const line = sampleSrc.slice(cursor, end).trim()
          cursor = end + 1
          if (!line || CHAPTER_RE.test(line)) continue
          if (/(?:求月票|求推薦|加更|作者的話|第.{1,6}章\s+\S+$)/.test(line) && line.length < 36) continue
          if (BROWSER_DIRTY_TRANS_RE.test(line) || BROWSER_DIRTY_META_RE.test(line)) continue
          chunkLines.push(line)
          collected += line.length + 1
        }
        prevEnd = cursor
        if (chunkLines.length) {
          excerpts.push(`--- 採樣片段 ${excerpts.length + 1}（約 ${pct}% 處）---\n${chunkLines.join('\n')}`)
        }
      }
      const previewText = `${statsSummary}\n\n${excerpts.join('\n\n') || sampleSrc.slice(0, 11400)}`
      return {
        totalChars,
        rangeChars,
        sampleRange,
        filteredDirtyCount: anchorStats.filteredDirtyCount,
        statsSummary,
        previewText,
        characterCandidates: charRank.block,
        topCharacterCount: charRank.count,
        preExtractedAnchors,
        preExtractedAnchorPool,
      }
    }

    const formatBytes = (bytes) => {
      const n = Math.max(0, Number(bytes) || 0)
      if (n < 1024) return `${n} B`
      const unit = n >= 1024 * 1024 ? 1024 * 1024 : 1024
      return `${Number((n / unit).toFixed(2))} ${unit === 1024 ? 'KiB' : 'MiB'}`
    }

    function SettingsOverlay({ ui, gameId, close }) {
      ensureAutoProofStyles()
      useLocale()
      useTheme()
      const [loading, setLoading] = React.useState(true)
      const [schema, setSchema] = React.useState([])
      const [draft, setDraft] = React.useState({})
      const [activeTab, setActiveTab] = React.useState('core')
      const [openHelpKey, setOpenHelpKey] = React.useState(null)
      const [statusMsg, setStatusMsg] = React.useState('')
      const [saving, setSaving] = React.useState(false)
      const [sampleText, setSampleText] = React.useState('')
      const [uploadedBookMeta, setUploadedBookMeta] = React.useState('')
      const [extracting, setExtracting] = React.useState(false)
      const [extractProgress, setExtractProgress] = React.useState(null)
      const [extractQuality, setExtractQuality] = React.useState(null)
      const [cardHasBuiltInVoices, setCardHasBuiltInVoices] = React.useState(false)
      const [hostBgModel, setHostBgModel] = React.useState('')
      const [hostDecisionStatus, setHostDecisionStatus] = React.useState({ supported: false, available: false, provider: '', model: '' })
      const [decisionKeyStatus, setDecisionKeyStatus] = React.useState({})
      const [durableLessons, setDurableLessons] = React.useState([])
      const [decisionKeyDraft, setDecisionKeyDraft] = React.useState('')
      const [decisionBusy, setDecisionBusy] = React.useState(false)
      const [decisionTestMsg, setDecisionTestMsg] = React.useState('')
      const [pluginVersion, setPluginVersion] = React.useState('')
      const [storageInfo, setStorageInfo] = React.useState(null)
      const [modelCatalog, setModelCatalog] = React.useState({ supported: true, loading: false, groups: [], error: '' })
      const [reasoningState, setReasoningState] = React.useState({ key: '', efforts: [], loading: false, error: '' })
      const EXTRACT_PREFS_KEY = 'dsh-autoproof-extract-prefs'
      const DEFAULT_EXTRACT_PREFS = {
        mode: 'style_only',
        extractStyleCard: true,
        extractAnchors: true,
        anchorMode: 'anonymized',
        sampleRange: 'full',
        extractVoices: false,
        targetVoiceCount: 16,
        mergeMode: 'replace',
      }
      const [extractPrefs, setExtractPrefs] = React.useState(() => {
        try {
          const rawSaved = typeof localStorage !== 'undefined' ? localStorage.getItem(EXTRACT_PREFS_KEY) : ''
          if (!rawSaved) return DEFAULT_EXTRACT_PREFS
          const parsed = JSON.parse(rawSaved)
          if (!parsed || typeof parsed !== 'object') return DEFAULT_EXTRACT_PREFS
          const vc = Number(parsed.targetVoiceCount)
          const am = parsed.anchorMode === 'raw' ? 'raw' : (parsed.anchorMode === 'masked' ? 'masked' : 'anonymized')
          const sr = parsed.sampleRange === 'opening_15' || parsed.sampleRange === 'early_30' ? parsed.sampleRange : 'full'
          return {
            mode: parsed.mode === 'full_novel' ? 'full_novel' : 'style_only',
            extractStyleCard: parsed.extractStyleCard !== false,
            extractAnchors: parsed.extractAnchors !== false,
            anchorMode: am,
            sampleRange: sr,
            extractVoices: Boolean(parsed.extractVoices),
            targetVoiceCount: Number.isFinite(vc) ? Math.max(10, Math.min(20, Math.round(vc))) : 16,
            mergeMode: parsed.mergeMode === 'merge' ? 'merge' : 'replace',
          }
        } catch {
          return DEFAULT_EXTRACT_PREFS
        }
      })
      const fileInputRef = React.useRef(null)
      const importJsonRef = React.useRef(null)
      const uploadedRawRef = React.useRef('')
      const progressTimerRef = React.useRef(null)

      const stopProgressPolling = () => {
        if (progressTimerRef.current) {
          clearInterval(progressTimerRef.current)
          progressTimerRef.current = null
        }
      }
      React.useEffect(() => () => stopProgressPolling(), [])

      const startProgressPolling = () => {
        stopProgressPolling()
        progressTimerRef.current = setInterval(async () => {
          try {
            const pRes = await ui.callHost('dsh-tavern-autoproof/extract-progress', { gameId: gameId || '' })
            if (pRes?.ok && pRes.progress) setExtractProgress(pRes.progress)
          } catch {}
        }, 800)
      }

      const saveExtractPrefs = (updater) => {
        setExtractPrefs((prev) => {
          const next = typeof updater === 'function' ? updater(prev) : updater
          try {
            if (typeof localStorage !== 'undefined') {
              localStorage.setItem(EXTRACT_PREFS_KEY, JSON.stringify(next))
            }
          } catch {}
          return next
        })
      }

      const applyExtractMode = (mode) => {
        if (mode === 'full_novel') {
          saveExtractPrefs((prev) => ({ ...prev, mode: 'full_novel', extractStyleCard: true, extractAnchors: true, anchorMode: 'raw', extractVoices: true }))
        } else {
          const defaultAnchor = draft.writerTier === 'flash' ? 'masked' : 'anonymized'
          saveExtractPrefs((prev) => ({ ...prev, mode: 'style_only', extractStyleCard: true, extractAnchors: true, anchorMode: defaultAnchor, extractVoices: false }))
        }
      }

      const runExtractStyle = async (textOverride, meta = {}) => {
        const target = String(textOverride ?? sampleText ?? '').trim()
        if (!target) {
          setStatusMsg('請先上傳小說／參考文本檔案（.txt / .md / .epub），或直接貼上一段範文')
          return
        }
        const prefs = meta.prefsOverride || extractPrefs
        const wantStyleCard = prefs.extractStyleCard !== false
        const wantAnchors = prefs.extractAnchors !== false
        const wantVoices = Boolean(prefs.extractVoices)
        if (!wantStyleCard && !wantAnchors && !wantVoices) {
          setStatusMsg('請至少勾選一項萃取目標（正面文風卡／寫作範例／多角色語言基因）')
          return
        }
        setExtracting(true)
        setExtractProgress({
          active: true,
          stages: {
            styleCard: { status: wantStyleCard ? 'running' : 'skipped' },
            anchors: { status: wantAnchors ? 'running' : 'skipped' },
            voices: { status: wantVoices ? 'running' : 'skipped' },
          },
        })
        setStatusMsg(meta.preMsg || '三階段深度萃取進行中，請稍候…')
        startProgressPolling()
        try {
          const existingVoicesNames = String(draft.characterVoices || '')
            .split(/\r?\n/)
            .map((l) => l.split('|')[0].trim())
            .filter((n) => n && !n.startsWith('#') && !n.startsWith('//'))
          const sampleRange = prefs.sampleRange === 'opening_15' || prefs.sampleRange === 'early_30' ? prefs.sampleRange : 'full'
          let charCands = ''
          if (wantVoices) {
            charCands = meta.characterCandidates || ''
            if (!charCands && uploadedRawRef.current) {
              charCands = rankFrequentCharactersInBrowser(uploadedRawRef.current, { maxCandidates: 36, knownNames: existingVoicesNames, sampleRange }).block
            }
          }
          let preExtractedAnchors = []
          let preExtractedAnchorPool = []
          if (wantAnchors && (prefs.anchorMode === 'raw' || prefs.anchorMode === 'masked')) {
            preExtractedAnchorPool = Array.isArray(meta.preExtractedAnchorPool) && meta.preExtractedAnchorPool.length
              ? meta.preExtractedAnchorPool
              : (uploadedRawRef.current ? extractStyleAnchorsInBrowser(uploadedRawRef.current, { perScene: 8, maxTotal: 64, sampleRange }) : [])
            preExtractedAnchors = Array.isArray(meta.preExtractedAnchors) && meta.preExtractedAnchors.length
              ? meta.preExtractedAnchors
              : preExtractedAnchorPool.slice(0, 24).map((x) => x.text)
          }
          const res = await ui.callHost('dsh-tavern-autoproof/extract-style', {
            gameId: gameId || '',
            sampleText: target,
            bookStatsSummary: meta.statsSummary || '',
            fileName: meta.fileName || '',
            characterCandidates: charCands,
            preExtractedAnchors,
            preExtractedAnchorPool,
            extractStyleCard: wantStyleCard,
            extractAnchors: wantAnchors,
            anchorMode: prefs.anchorMode,
            sampleRange,
            writerTier: draft.writerTier === 'flash' ? 'flash' : 'flagship',
            extractVoices: wantVoices,
            targetVoiceCount: Math.max(10, Math.min(20, Number(prefs.targetVoiceCount) || 16)),
            mergeMode: prefs.mergeMode === 'merge' ? 'merge' : 'replace',
            existingAnchorsText: String(draft.sampleAnchorsText || ''),
            existingVoicesText: String(draft.characterVoices || ''),
          })
          if (res?.stages) setExtractProgress({ active: false, stages: res.stages })
          if (res?.qualityReport) setExtractQuality(res.qualityReport)
          if (res?.ok) {
            setDraft((prev) => ({
              ...prev,
              ...(wantStyleCard && res.styleCard ? { styleCardText: res.styleCard, styleCardEnabled: true } : {}),
              ...(wantAnchors && res.anchorsText ? { sampleAnchorsText: res.anchorsText, sampleAnchorsEnabled: true } : {}),
              ...(wantVoices && res.characterVoicesText ? { characterVoices: res.characterVoicesText } : {}),
            }))
            const extras = []
            if (wantStyleCard && res.styleCard) extras.push('正面文風卡')
            if (wantAnchors && res.anchorsCount) {
              const amLabel = res.anchorMode === 'masked' ? '實體脫敏' : (res.anchorMode === 'anonymized' ? 'AI脫敏' : '輪轉')
              extras.push(`${res.anchorsCount} 段${amLabel}範例`)
            }
            if (wantVoices && res.characterVoicesCount) extras.push(`${res.characterVoicesCount} 位核心角色基因`)
            const mergeNote = res.mergeMode === 'merge' ? '（已合併追加）' : ''
            const warnStages = []
            if (res.stages?.styleCard?.status === 'error') warnStages.push('文風卡失敗')
            if (res.stages?.anchors?.status === 'error') warnStages.push('範例失敗')
            else if (res.stages?.anchors?.status === 'fallback') warnStages.push('範例已降級本地均衡精選')
            if (res.stages?.voices?.status === 'error') warnStages.push('角色失敗')
            const warnNote = warnStages.length ? `｜部分提醒：${warnStages.join('、')}` : ''
            const keptVoiceNote = (!wantVoices && String(draft.characterVoices || '').trim())
              ? '（保留既有角色基因未動）'
              : ''
            setStatusMsg(`✓ 萃取完成${mergeNote}：${extras.join('、') || '完成'}${keptVoiceNote}${warnNote}，請記得點擊「儲存至本角色卡」`)
          } else {
            setStatusMsg(`萃取失敗：${res?.error || '未回傳有效結果'}`)
          }
        } catch (err) {
          setStatusMsg(`萃取失敗：${err?.message || String(err)}`)
        } finally {
          stopProgressPolling()
          setExtracting(false)
        }
      }

      const handleExtractStyle = () => runExtractStyle()

      const handleNovelFileChange = async (e) => {
        const file = e.target.files?.[0]
        if (e.target) e.target.value = ''
        if (!file) return
        const lowerName = (file.name || '').toLowerCase()
        const isEpub = /\.epub$/i.test(lowerName) || file.type === 'application/epub+zip'
        const isPlain = /\.(txt|md|markdown)$/i.test(lowerName) || (file.type && file.type.startsWith('text/'))
        if (!isEpub && !isPlain) {
          setStatusMsg('僅支援小說／文本檔（.txt / .md / .epub）；若為 .pdf 請先轉存為 .txt 或 .epub 再上傳')
          return
        }
        try {
          setExtracting(true)
          setStatusMsg(
            isEpub
              ? `正在解析電子書《${file.name}》章節並進行全書統計與均勻採樣…`
              : `正在讀取《${file.name}》並進行全書統計與均勻採樣…`
          )
          const buf = await file.arrayBuffer()
          let decoded = ''
          let epubMeta = ''
          if (isEpub) {
            const epub = await decodeEpubBuffer(buf)
            decoded = epub.text
            epubMeta = epub.chapterCount ? `｜EPUB ${epub.chapterCount} 章` : ''
          } else {
            decoded = decodeNovelBuffer(buf)
          }
          uploadedRawRef.current = decoded
          const skipVoices = !extractPrefs.extractVoices
          const existingVoicesNames = String(draft.characterVoices || '')
            .split(/\r?\n/)
            .map((l) => l.split('|')[0].trim())
            .filter((n) => n && !n.startsWith('#') && !n.startsWith('//'))
          const activeSampleRange = extractPrefs.sampleRange === 'opening_15' || extractPrefs.sampleRange === 'early_30' ? extractPrefs.sampleRange : 'full'
          const sampled = sampleNovelInBrowser(decoded, { skipCharacterRanking: skipVoices, knownNames: existingVoicesNames, sampleRange: activeSampleRange })
          if (sampled.totalChars < 60) {
            setExtracting(false)
            setStatusMsg('檔案內容過短或無法解碼（請確認為有效 .txt / .md / .epub 檔，且非掃描圖檔或 DRM 加密書）')
            return
          }
          setSampleText(sampled.previewText)
          const dirtyNote = sampled.filteredDirtyCount ? `｜已過濾髒片段 ${sampled.filteredDirtyCount} 段` : ''
          setUploadedBookMeta(`${file.name}${epubMeta}｜${sampled.statsSummary.replace(/^【客觀語言指紋（|）】/g, (m) => (m === '）】' ? '：' : ''))}${sampled.topCharacterCount ? `｜偵測高頻角色 ${sampled.topCharacterCount} 位` : ''}${sampled.preExtractedAnchorPool?.length ? `｜候選範例 ${sampled.preExtractedAnchorPool.length} 段` : ''}${dirtyNote}`)
          const modeLabel = extractPrefs.extractVoices
            ? '全書統計、8 場景候選池與高頻角色排行'
            : (extractPrefs.extractAnchors && extractPrefs.anchorMode === 'masked' ? '純文風與 0-Token 實體脫敏採樣' : (extractPrefs.extractAnchors && extractPrefs.anchorMode === 'anonymized' ? '純文風與 8 場景 AI 脫敏採樣' : '純文風節奏採樣'))
          await runExtractStyle(sampled.previewText, {
            fileName: file.name,
            statsSummary: sampled.statsSummary,
            characterCandidates: sampled.characterCandidates || '',
            preExtractedAnchors: sampled.preExtractedAnchors || [],
            preExtractedAnchorPool: sampled.preExtractedAnchorPool || [],
            preMsg: `已讀取《${file.name}》完成${modeLabel}，啟動三階段深度萃取…`,
          })
        } catch (err) {
          setExtracting(false)
          setStatusMsg(`讀取檔案失敗：${err?.message || String(err)}`)
        }
      }

      const refreshModelCatalog = async () => {
        setModelCatalog((prev) => ({ ...prev, loading: true, error: '' }))
        try {
          const res = await ui.callHost('dsh-tavern-autoproof/list-models', {})
          setModelCatalog({
            supported: res?.supported !== false,
            loading: false,
            groups: Array.isArray(res?.groups) ? res.groups : [],
            error: res?.error || '',
          })
        } catch (e) {
          setModelCatalog((prev) => ({ ...prev, loading: false, error: String(e?.message || e).slice(0, 100) }))
        }
      }

      React.useEffect(() => {
        let alive = true
        ;(async () => {
          try {
            const [res, modelRes] = await Promise.all([
              ui.callHost('dsh-tavern-autoproof/get-settings', { gameId }),
              ui.callHost('dsh-tavern-autoproof/list-models', {}).catch(() => null),
            ])
            if (!alive) return
            setSchema(Array.isArray(res?.schema) ? res.schema : [])
            setDraft(res?.settings && typeof res.settings === 'object' ? res.settings : {})
            setCardHasBuiltInVoices(Boolean(res?.cardHasBuiltInVoices))
            setHostBgModel(res?.hostBgModel || '')
            if (res?.hostDecisionStatus) setHostDecisionStatus(res.hostDecisionStatus)
            if (res?.decisionKeyStatus) setDecisionKeyStatus(res.decisionKeyStatus)
            setDurableLessons(Array.isArray(res?.durableLessons) ? res.durableLessons : [])
            setPluginVersion(res?.pluginVersion || '')
            setStorageInfo(res?.storage || null)
            if (modelRes) {
              setModelCatalog({
                supported: modelRes?.supported !== false,
                loading: false,
                groups: Array.isArray(modelRes?.groups) ? modelRes.groups : [],
                error: modelRes?.error || '',
              })
            }
          } catch (e) {
            if (alive) setStatusMsg('讀取設定失敗：' + String(e?.message || e).slice(0, 120))
          } finally {
            if (alive) setLoading(false)
          }
        })()
        return () => { alive = false }
      }, [])

      const selectedModelKey = (draft.customModelProvider && draft.customModelId)
        ? JSON.stringify({ provider: draft.customModelProvider, model: draft.customModelId })
        : ''

      React.useEffect(() => {
        if (!selectedModelKey) {
          setReasoningState({ key: '', efforts: [], loading: false, error: '' })
          return
        }
        let alive = true
        setReasoningState({ key: selectedModelKey, efforts: [], loading: true, error: '' })
        ;(async () => {
          try {
            const sel = JSON.parse(selectedModelKey)
            const res = await ui.callHost('dsh-tavern-autoproof/model-reasoning', sel)
            if (!alive) return
            setReasoningState({
              key: selectedModelKey,
              efforts: Array.isArray(res?.efforts) ? res.efforts : [],
              loading: false,
              error: res?.error || '',
            })
          } catch (e) {
            if (alive) {
              setReasoningState({
                key: selectedModelKey,
                efforts: [],
                loading: false,
                error: String(e?.message || e).slice(0, 100),
              })
            }
          }
        })()
        return () => { alive = false }
      }, [selectedModelKey])

      const updateField = (key, value) => {
        setDraft((prev) => ({ ...prev, [key]: value }))
        setStatusMsg('')
      }

      const handleSave = async (scope) => {
        setSaving(true)
        setStatusMsg('')
        try {
          const res = await ui.callHost('dsh-tavern-autoproof/save-settings', {
            gameId,
            settings: draft,
            scope,
          })
          if (res?.ok === false) {
            setStatusMsg('儲存失敗：' + String(res.error || '寫入插件資料失敗'))
            return
          }
          if (res?.settings) setDraft(res.settings)
          if (res?.storage) setStorageInfo(res.storage)
          setStatusMsg(
            scope === 'global'
              ? '✓ 已設為全域預設（引擎參數全域共用；文風卡／範例／角色基因保留於本卡）'
              : `✓ 已儲存至本角色卡${res?.savedCardName ? `（${res.savedCardName}）` : ''}`
          )
        } catch (e) {
          setStatusMsg('儲存失敗：' + String(e?.message || e).slice(0, 120))
        } finally {
          setSaving(false)
        }
      }

      const handleReset = async () => {
        setSaving(true)
        setStatusMsg('')
        try {
          const res = await ui.callHost('dsh-tavern-autoproof/reset-settings', { gameId, scope: 'game' })
          if (res?.ok === false) {
            setStatusMsg('重設失敗：' + String(res.error || '寫入插件資料失敗'))
            return
          }
          if (res?.settings) setDraft(res.settings)
          if (res?.storage) setStorageInfo(res.storage)
          setStatusMsg('✓ 已恢復為預設設定')
        } catch (e) {
          setStatusMsg('重設失敗：' + String(e?.message || e).slice(0, 120))
        } finally {
          setSaving(false)
        }
      }

      const handleClearGoldenAnchors = async () => {
        if (!gameId) return
        setSaving(true)
        setStatusMsg('')
        try {
          const res = await ui.callHost('dsh-tavern-autoproof/clear-golden-anchors', { gameId })
          if (res?.ok === false) {
            setStatusMsg('清空失敗：' + String(res.error || '寫入插件資料失敗'))
            return
          }
          if (res?.storage) setStorageInfo(res.storage)
          const cnt = Number(res?.clearedCount) || 0
          setStatusMsg(cnt > 0 ? `✓ 已清空本局自舉範例（共 ${cnt} 段）` : '✓ 本局目前沒有已採收的自舉範例')
        } catch (e) {
          setStatusMsg('清空失敗：' + String(e?.message || e).slice(0, 120))
        } finally {
          setSaving(false)
        }
      }

      const handleClearLessons = async () => {
        if (!gameId) return
        setSaving(true)
        setStatusMsg('')
        try {
          const res = await ui.callHost('dsh-tavern-autoproof/clear-lessons', { gameId })
          if (res?.ok === false) {
            setStatusMsg('清空教訓失敗：' + String(res.error || '寫入插件資料失敗'))
            return
          }
          setDurableLessons([])
          const cnt = Number(res?.clearedCount) || 0
          setStatusMsg(cnt > 0 ? `✓ 已清空本卡長期教訓（共 ${cnt} 條）` : '✓ 本卡目前沒有累積長期教訓')
        } catch (e) {
          setStatusMsg('清空教訓失敗：' + String(e?.message || e).slice(0, 120))
        } finally {
          setSaving(false)
        }
      }

      const applyPreset = (preset) => {
        if (!preset || !preset.values) return
        setDraft((prev) => ({ ...prev, ...preset.values }))
        setStatusMsg(`✓ 已套用「${preset.label}」預設（保留既有文風卡／白名單／專用模型），請點擊下方「儲存」生效`)
      }

      const handleExportSettings = () => {
        try {
          const payload = {
            format: 'dsh-tavern-autoproof-settings',
            version: pluginVersion || '1.47.2',
            exportedAt: new Date().toISOString(),
            settings: draft,
          }
          const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8' })
          const url = URL.createObjectURL(blob)
          const a = document.createElement('a')
          a.href = url
          a.download = `autoproof-settings-${gameId || 'global'}.json`
          document.body.appendChild(a)
          a.click()
          document.body.removeChild(a)
          setTimeout(() => URL.revokeObjectURL(url), 1000)
          setStatusMsg('✓ 已匯出設定 JSON 備份檔')
        } catch (err) {
          setStatusMsg('匯出失敗：' + String(err?.message || err).slice(0, 100))
        }
      }

      const handleImportSettingsChange = async (e) => {
        const file = e.target.files?.[0]
        if (e.target) e.target.value = ''
        if (!file) return
        try {
          const text = await file.text()
          const parsed = JSON.parse(text)
          const src = (parsed && typeof parsed === 'object' && parsed.settings && typeof parsed.settings === 'object')
            ? parsed.settings
            : parsed
          if (!src || typeof src !== 'object' || Array.isArray(src)) {
            setStatusMsg('匯入失敗：JSON 結構不正確')
            return
          }
          const allowedKeys = new Set(schema.map((f) => f.key))
          const picked = {}
          let count = 0
          for (const [k, v] of Object.entries(src)) {
            if (allowedKeys.size === 0 || allowedKeys.has(k)) {
              picked[k] = v
              count += 1
            }
          }
          if (!count) {
            setStatusMsg('匯入失敗：未在檔案中找到任何有效設定欄位')
            return
          }
          setDraft((prev) => ({ ...prev, ...picked }))
          setStatusMsg(`✓ 已匯入 ${count} 項設定至草稿，請點擊下方「儲存」生效`)
        } catch (err) {
          setStatusMsg('匯入失敗：' + String(err?.message || err).slice(0, 120))
        }
      }

      const tabFields = schema.filter((f) => !f.hidden && !f.customRender && (f.group || 'core') === activeTab)
      const primaryFields = tabFields.filter((f) => !ADVANCED_FIELD_KEYS.has(f.key))
      const advancedFields = tabFields.filter((f) => ADVANCED_FIELD_KEYS.has(f.key))

      const renderControl = (field) => {
        const val = draft[field.key] ?? field.default
        if (field.type === 'boolean') {
          const on = Boolean(val)
          return h(
            'button',
            {
              type: 'button',
              role: 'switch',
              'aria-checked': on,
              'aria-label': field.label,
              'data-on': on ? 'true' : 'false',
              className: 'apf-switch',
              onClick: () => updateField(field.key, !on),
              title: on ? '已開啟（點擊關閉）' : '已關閉（點擊開啟）',
            },
            h('span', { className: 'apf-switch-thumb' })
          )
        }
        if (field.type === 'number') {
          return h('input', {
            type: 'number',
            className: 'apf-input',
            min: field.min,
            max: field.max,
            step: field.step || 1,
            value: Number(val ?? field.default ?? 8),
            onChange: (e) => updateField(field.key, Number(e.target.value)),
            style: {
              width: '76px',
              padding: '5px 8px',
              textAlign: 'right',
            },
          })
        }
        if (field.type === 'select') {
          const opts = field.options || []
          return h(
            'select',
            {
              className: 'apf-select',
              value: String(val ?? field.default ?? ''),
              onChange: (e) => updateField(field.key, e.target.value),
              style: {
                width: '100%',
                minWidth: 0,
                padding: '6px 8px',
                cursor: 'pointer',
              },
            },
            ...opts.map((o) => h('option', { key: o.value, value: o.value }, o.label))
          )
        }
        if (field.type === 'textarea') {
          const isAnchorsField = field.key === 'sampleAnchorsText'
          const isVoicesField = field.key === 'characterVoices'
          const anchorCov = isAnchorsField ? countClientAnchorsByScene(val) : null
          const voiceStat = isVoicesField ? countClientVoicesStats(val) : null
          return h(
            React.Fragment,
            null,
            isAnchorsField
              ? h(
                  'div',
                  { style: { display: 'flex', flexWrap: 'wrap', gap: '4px', marginTop: '7px', alignItems: 'center' } },
                  h('span', { style: { fontSize: '10.5px', color: 'var(--ap-muted)', marginRight: '2px' } }, `共 ${anchorCov.total} 段：`),
                  ...SCENE_META_8.map((meta) => {
                    const cnt = anchorCov.counts[meta.key] || 0
                    const rich = cnt >= 3
                    const empty = cnt === 0
                    return h(
                      'span',
                      {
                        key: meta.key,
                        className: 'apf-pill',
                        style: {
                          padding: '1px 6px',
                          fontSize: '10px',
                          color: empty ? 'var(--ap-muted)' : (rich ? 'var(--ap-good)' : 'var(--ap-accent)'),
                          background: empty ? 'transparent' : (rich ? 'rgba(16,185,129,0.12)' : 'var(--ap-accent-soft)'),
                          borderColor: empty ? 'var(--ap-border)' : (rich ? 'rgba(16,185,129,0.35)' : 'var(--ap-accent-border)'),
                          opacity: empty ? 0.65 : 1,
                        },
                      },
                      `${meta.tag} ${cnt}`
                    )
                  })
                )
              : null,
            isVoicesField
              ? h(
                  'div',
                  { style: { display: 'flex', flexWrap: 'wrap', gap: '6px', marginTop: '7px', fontSize: '10.5px', color: 'var(--ap-muted)' } },
                  h('span', null, `已收錄 ${voiceStat.total}/20 位核心角色`),
                  h('span', null, `｜附台詞範例 ${voiceStat.withSamples} 位`)
                )
              : null,
            h('textarea', {
              className: 'apf-textarea',
              value: String(val ?? ''),
              rows: isAnchorsField || isVoicesField ? 6 : (field.rows || 3),
              placeholder: field.placeholder || '',
              onChange: (e) => updateField(field.key, e.target.value),
              style: {
                width: '100%',
                minHeight: isAnchorsField || isVoicesField ? '118px' : '78px',
                marginTop: '6px',
                padding: '7px 9px',
                lineHeight: 1.5,
                resize: 'vertical',
              },
            })
          )
        }
        return null
      }

      const renderFieldRow = (field) => {
        const badge = TIER_BADGE[field.tier] || TIER_BADGE.local
        const helpOpen = openHelpKey === field.key
        const isTextarea = field.type === 'textarea'
        return h(
          'div',
          {
            key: field.key,
            className: isTextarea ? 'apf-field is-wide' : 'apf-field',
          },
          h(
            'div',
            { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap' } },
            h(
              'div',
              { style: { display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap', flex: '1 1 200px', minWidth: 0 } },
              h('span', { style: { fontSize: '13px', fontWeight: 600, color: 'var(--ap-ink)' } }, field.label),
              h(
                'button',
                {
                  type: 'button',
                  title: field.help || '',
                  onClick: () => setOpenHelpKey(helpOpen ? null : field.key),
                  style: {
                    width: '18px',
                    height: '18px',
                    borderRadius: '999px',
                    border: helpOpen ? '1px solid var(--ap-accent)' : '1px solid var(--ap-border)',
                    background: helpOpen ? 'var(--ap-accent-soft)' : 'transparent',
                    color: helpOpen ? 'var(--ap-accent)' : 'var(--ap-muted)',
                    fontSize: '11px',
                    fontWeight: 700,
                    lineHeight: '16px',
                    padding: 0,
                    cursor: 'pointer',
                    flexShrink: 0,
                  },
                },
                '?'
              ),
              h(
                'span',
                {
                  className: 'apf-pill',
                  style: {
                    fontSize: '10px',
                    background: badge.bg,
                    color: badge.color,
                    borderColor: badge.border,
                    whiteSpace: 'nowrap',
                  },
                },
                badge.text
              )
            ),
            isTextarea ? null : renderControl(field)
          ),
          isTextarea ? renderControl(field) : null,
          helpOpen && field.help
            ? h('div', { className: 'apf-help-box' }, field.help)
            : null
        )
      }

      const tabCounts = {}
      for (const f of schema) {
        if (f.hidden) continue
        const g = f.group || 'core'
        tabCounts[g] = (tabCounts[g] || 0) + 1
      }

      return h(
        'div',
        shellProps('apf-modal-flex', { width: 'min(720px, calc(100vw - 24px))', maxWidth: '100%', margin: '16px auto', padding: '16px', maxHeight: 'min(88vh, calc(100dvh - 24px))' }),
        renderAtmos(),
        h(
          'div',
          { className: 'apf-modal-inner', style: MODAL_INNER_STYLE },
          h(
            'div',
            { className: 'apf-head' },
          h(
            'div',
            { className: 'apf-head-brand' },
            renderBrandLogo(40),
            h(
              'div',
              { style: { minWidth: 0 } },
              h('h3', { className: 'apf-title' }, `澄文 · AutoProof${pluginVersion ? ` v${pluginVersion}` : ''} 設定`),
              h('div', { className: 'apf-sub' }, '點擊各項目 ? 查看細節 · 支援右上角亮暗與繁簡切換')
            )
          ),
          h(
            'div',
            { className: 'apf-head-actions' },
            h(ThemeSwitch, null),
            h(LocaleSwitch, null),
            h('button', { type: 'button', onClick: close, className: 'apf-btn apf-btn-icon', 'aria-label': '關閉' }, apIcon('close', 14))
          )
        ),
        h(
          'div',
          { className: 'apf-presets' },
          h('span', { className: 'apf-preset-lbl' }, '一鍵預設'),
          ...SETTINGS_PRESETS.map((p) =>
            h(
              'button',
              {
                key: p.id,
                type: 'button',
                disabled: saving,
                title: p.desc,
                onClick: () => applyPreset(p),
                className: 'apf-btn apf-btn-sm',
              },
              apIcon(p.icon, 13),
              h('span', null, p.label)
            )
          )
        ),
        h(
          'div',
          { className: 'apf-tab-bar', role: 'tablist' },
          ...GROUP_TABS.map((t) =>
            h(
              'button',
              {
                key: t.id,
                type: 'button',
                role: 'tab',
                'aria-selected': activeTab === t.id,
                onClick: () => setActiveTab(t.id),
                className: `apf-tab${activeTab === t.id ? ' is-active' : ''}`,
              },
              apIcon(t.icon, 13),
              h('span', null, t.label),
              tabCounts[t.id] ? h('span', { className: 'apf-tab-cnt' }, String(tabCounts[t.id])) : null
            )
          )
        ),
        h(
          'div',
          { className: 'apf-modal-scroll apf-scroll' },
          loading
            ? h('div', { style: { padding: '24px', textAlign: 'center', color: 'var(--ap-muted)', fontSize: '13px' } }, '載入設定中…')
            : h(
                React.Fragment,
                null,
                activeTab === 'style'
                  ? h(
                      'div',
                      {
                        style: {
                          padding: '12px',
                          borderRadius: 'var(--ap-radius-md)',
                          background: 'linear-gradient(135deg, var(--ap-accent-soft), var(--ap-panel))',
                          border: '1px solid var(--ap-accent-border)',
                          marginBottom: '10px',
                        },
                      },
                      h(
                        'div',
                        { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap', marginBottom: '8px' } },
                        h('span', { style: { fontSize: '13px', fontWeight: 700, color: 'var(--ap-accent)' } }, '一鍵從範文／小說萃取文風（原創卡／同人卡皆適用）'),
                        h(
                          'div',
                          { style: { display: 'flex', gap: '6px', flexWrap: 'wrap' } },
                          h('input', {
                            ref: fileInputRef,
                            type: 'file',
                            accept: '.txt,.md,.epub,text/plain,text/markdown,application/epub+zip',
                            onChange: handleNovelFileChange,
                            style: { display: 'none' },
                          }),
                          h(
                            'button',
                            {
                              type: 'button',
                              disabled: extracting,
                              onClick: () => fileInputRef.current?.click(),
                              className: 'apf-btn',
                              style: {
                                border: '1px solid var(--ap-good-border)',
                                background: 'var(--ap-good-soft)',
                                color: 'var(--ap-good)',
                              },
                            },
                            apIcon('upload', 13),
                            h('span', null, '上傳文本 (.txt/.md/.epub)')
                          ),
                          h(
                            'button',
                            {
                              type: 'button',
                              disabled: extracting,
                              onClick: handleExtractStyle,
                              className: 'apf-btn apf-btn-primary',
                              style: {
                                border: '1px solid var(--ap-accent)',
                                background: 'var(--ap-accent)',
                                color: 'var(--ap-accent-ink)',
                              },
                            },
                            apIcon('spark', 13),
                            h('span', null, extracting
                              ? '萃取中…'
                              : (extractPrefs.extractVoices
                                ? '一鍵萃取文風與基因'
                                : (extractPrefs.extractAnchors
                                  ? (extractPrefs.anchorMode === 'masked' ? '萃取純文風＋實體脫敏' : (extractPrefs.anchorMode === 'anonymized' ? '萃取純文風＋AI脫敏' : '萃取純文風＋範例'))
                                  : '僅萃取正面文風')))
                          )
                        )
                      ),
                      h(
                        'div',
                        {
                          style: {
                            display: 'flex',
                            flexWrap: 'wrap',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: '8px',
                            marginBottom: '8px',
                            padding: '6px 9px',
                            borderRadius: 'var(--ap-radius-sm)',
                            background: 'var(--ap-panel)',
                            border: '1px solid var(--ap-border)',
                          },
                        },
                        h('span', { style: { fontSize: '11px', fontWeight: 700, color: 'var(--ap-ink)' } }, '前台寫作模型檔位（自由選擇）'),
                        h(
                          'div',
                          { style: { display: 'flex', gap: '6px', flexWrap: 'wrap' } },
                          [
                            { id: 'flagship', label: '旗艦全功能 (3400字)' },
                            { id: 'flash', label: 'Flash 輕量精準 (1400字)' },
                          ].map((tOpt) => {
                            const activeTier = (draft.writerTier === 'flash' ? 'flash' : 'flagship') === tOpt.id
                            return h(
                              'button',
                              {
                                key: tOpt.id,
                                type: 'button',
                                onClick: () => setDraft((prev) => ({ ...prev, writerTier: tOpt.id })),
                                className: 'apf-btn',
                                style: {
                                  padding: '2px 9px',
                                  fontSize: '11px',
                                  border: `1px solid ${activeTier ? 'var(--ap-accent)' : 'var(--ap-border)'}`,
                                  background: activeTier ? 'var(--ap-accent)' : 'transparent',
                                  color: activeTier ? 'var(--ap-accent-ink)' : 'var(--ap-ink)',
                                },
                              },
                              tOpt.label
                            )
                          })
                        )
                      ),
                      h(
                        'div',
                        {
                          style: {
                            display: 'flex',
                            flexWrap: 'wrap',
                            alignItems: 'center',
                            gap: '8px',
                            marginBottom: '8px',
                            padding: '7px 9px',
                            borderRadius: 'var(--ap-radius-sm)',
                            background: 'var(--ap-panel-soft)',
                            border: '1px solid var(--ap-border)',
                          },
                        },
                        h(
                          'div',
                          { style: { display: 'flex', gap: '6px', flexWrap: 'wrap' } },
                          [
                            { id: 'style_only', label: '僅借文風（原創／通用）' },
                            { id: 'full_novel', label: '完整萃取（同人／小說）' },
                          ].map((mOpt) => {
                            const active = extractPrefs.mode === mOpt.id
                            return h(
                              'button',
                              {
                                key: mOpt.id,
                                type: 'button',
                                disabled: extracting,
                                onClick: () => applyExtractMode(mOpt.id),
                                className: 'apf-btn',
                                style: {
                                  padding: '3px 9px',
                                  fontSize: '11px',
                                  border: `1px solid ${active ? 'var(--ap-accent)' : 'var(--ap-border)'}`,
                                  background: active ? 'var(--ap-accent)' : 'transparent',
                                  color: active ? 'var(--ap-accent-ink)' : 'var(--ap-ink)',
                                },
                              },
                              mOpt.label
                            )
                          })
                        ),
                        h(
                          'div',
                          { style: { display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '10px', fontSize: '11px', color: 'var(--ap-ink)' } },
                          h(
                            'label',
                            { style: { display: 'inline-flex', alignItems: 'center', gap: '4px', cursor: 'pointer' } },
                            h('input', {
                              type: 'checkbox',
                              disabled: extracting,
                              checked: extractPrefs.extractStyleCard !== false,
                              onChange: (e) => {
                                const checked = Boolean(e.target.checked)
                                saveExtractPrefs((prev) => ({ ...prev, extractStyleCard: checked }))
                              },
                            }),
                            '正面文風卡'
                          ),
                          h(
                            'label',
                            { style: { display: 'inline-flex', alignItems: 'center', gap: '4px', cursor: 'pointer' } },
                            h('input', {
                              type: 'checkbox',
                              disabled: extracting,
                              checked: Boolean(extractPrefs.extractAnchors),
                              onChange: (e) => {
                                const checked = Boolean(e.target.checked)
                                saveExtractPrefs((prev) => ({
                                  ...prev,
                                  extractAnchors: checked,
                                  mode: prev.extractVoices ? 'full_novel' : 'style_only',
                                }))
                              },
                            }),
                            '寫作範例輪轉'
                          ),
                          extractPrefs.extractAnchors
                            ? h(
                                'select',
                                {
                                  'aria-label': '寫作範例類型',
                                  className: 'apf-select',
                                  disabled: extracting,
                                  value: extractPrefs.anchorMode,
                                  onChange: (e) => {
                                    const nextMode = e.target.value === 'raw' ? 'raw' : (e.target.value === 'masked' ? 'masked' : 'anonymized')
                                    saveExtractPrefs((prev) => ({ ...prev, anchorMode: nextMode }))
                                  },
                                  style: { padding: '2px 6px', fontSize: '11px', cursor: 'pointer' },
                                },
                                h('option', { value: 'masked' }, '原文實體脫敏（0-Token 保句法 · Flash 推薦）'),
                                h('option', { value: 'anonymized' }, 'AI 重寫脫敏（4+4 場景 · 旗艦推薦）'),
                                h('option', { value: 'raw' }, '原文精選（8 場景 · 同人原作）')
                              )
                            : null,
                          h(
                            'select',
                            {
                              'aria-label': '採樣範圍',
                              className: 'apf-select',
                              disabled: extracting,
                              value: extractPrefs.sampleRange || 'full',
                              onChange: (e) => {
                                const nextRange = e.target.value === 'opening_15' || e.target.value === 'early_30' ? e.target.value : 'full'
                                saveExtractPrefs((prev) => ({ ...prev, sampleRange: nextRange }))
                              },
                              style: { padding: '2px 6px', fontSize: '11px', cursor: 'pointer' },
                            },
                            h('option', { value: 'full' }, '全書均勻採樣'),
                            h('option', { value: 'early_30' }, '前 30%（防後期劇透）'),
                            h('option', { value: 'opening_15' }, '前 15%（開局防劇透）')
                          ),
                          h(
                            'label',
                            { style: { display: 'inline-flex', alignItems: 'center', gap: '4px', cursor: 'pointer' } },
                            h('input', {
                              type: 'checkbox',
                              disabled: extracting,
                              checked: Boolean(extractPrefs.extractVoices),
                              onChange: (e) => {
                                const checked = Boolean(e.target.checked)
                                saveExtractPrefs((prev) => ({
                                  ...prev,
                                  extractVoices: checked,
                                  mode: checked ? 'full_novel' : 'style_only',
                                }))
                              },
                            }),
                            '多角色語言基因'
                          ),
                          extractPrefs.extractVoices
                            ? h(
                                'select',
                                {
                                  'aria-label': '核心角色上限',
                                  className: 'apf-select',
                                  disabled: extracting,
                                  value: String(extractPrefs.targetVoiceCount || 16),
                                  onChange: (e) => {
                                    const n = Math.max(10, Math.min(20, Number(e.target.value) || 16))
                                    saveExtractPrefs((prev) => ({ ...prev, targetVoiceCount: n }))
                                  },
                                  style: { padding: '2px 6px', fontSize: '11px', cursor: 'pointer' },
                                },
                                h('option', { value: '10' }, '上限 10 位'),
                                h('option', { value: '12' }, '上限 12 位'),
                                h('option', { value: '16' }, '上限 16 位（推薦）'),
                                h('option', { value: '20' }, '上限 20 位')
                              )
                            : null,
                          h(
                            'select',
                            {
                              'aria-label': '寫入模式',
                              className: 'apf-select',
                              disabled: extracting,
                              value: extractPrefs.mergeMode || 'replace',
                              onChange: (e) => {
                                const m = e.target.value === 'merge' ? 'merge' : 'replace'
                                saveExtractPrefs((prev) => ({ ...prev, mergeMode: m }))
                              },
                              style: { padding: '2px 6px', fontSize: '11px', cursor: 'pointer' },
                            },
                            h('option', { value: 'replace' }, '覆蓋現有'),
                            h('option', { value: 'merge' }, '合併追加（續集／補缺）')
                          )
                        ),
                        h(
                          'div',
                          { style: { display: 'flex', flexWrap: 'wrap', gap: '6px', width: '100%', paddingTop: '2px' } },
                          h(
                            'button',
                            {
                              type: 'button',
                              disabled: extracting,
                              onClick: () => runExtractStyle(undefined, {
                                prefsOverride: { ...extractPrefs, extractStyleCard: false, extractAnchors: true, extractVoices: false },
                                preMsg: '正在單獨重抽 8 場景寫作範例…',
                              }),
                              className: 'apf-btn',
                              style: { padding: '2px 8px', fontSize: '10.5px', border: '1px solid var(--ap-border)', background: 'transparent', color: 'var(--ap-ink)' },
                            },
                            '只重抽範例'
                          ),
                          h(
                            'button',
                            {
                              type: 'button',
                              disabled: extracting,
                              onClick: () => runExtractStyle(undefined, {
                                prefsOverride: { ...extractPrefs, extractStyleCard: false, extractAnchors: false, extractVoices: true },
                                preMsg: '正在單獨重抽核心角色語言基因與台詞…',
                              }),
                              className: 'apf-btn',
                              style: { padding: '2px 8px', fontSize: '10.5px', border: '1px solid var(--ap-border)', background: 'transparent', color: 'var(--ap-ink)' },
                            },
                            '只重抽角色'
                          )
                        )
                      ),
                      extractProgress?.stages
                        ? h(
                            'div',
                            {
                              style: {
                                display: 'flex',
                                flexWrap: 'wrap',
                                gap: '6px',
                                marginBottom: '8px',
                                padding: '6px 8px',
                                borderRadius: 'var(--ap-radius-sm)',
                                background: 'var(--ap-panel-soft)',
                                border: '1px solid var(--ap-border)',
                                fontSize: '10.5px',
                              },
                            },
                            ...[
                              ['styleCard', '① 文風卡'],
                              ['anchors', '② 8 場景範例'],
                              ['voices', '③ 核心角色聲線'],
                            ].map(([key, label]) => {
                              const st = extractProgress.stages[key] || { status: 'skipped' }
                              const txt = st.status === 'running' ? '萃取中…'
                                : st.status === 'done' ? `✓ 完成${st.count ? ` (${st.count})` : ''}`
                                : st.status === 'fallback' ? `△ 降級${st.count ? ` (${st.count})` : ''}`
                                : st.status === 'error' ? '✕ 失敗'
                                : st.status === 'skipped' ? '略過' : '待命'
                              const col = st.status === 'done' ? 'var(--ap-good)'
                                : st.status === 'running' ? 'var(--ap-accent)'
                                : st.status === 'fallback' ? 'var(--ap-warn)'
                                : st.status === 'error' ? 'var(--ap-bad, #f87171)'
                                : 'var(--ap-muted)'
                              return h(
                                'span',
                                { key, className: 'apf-pill', style: { padding: '1px 7px', fontSize: '10.5px', color: col, borderColor: 'var(--ap-border)' } },
                                `${label}：${txt}`
                              )
                            })
                          )
                        : null,
                      extractQuality
                        ? h(
                            'div',
                            {
                              style: {
                                fontSize: '10.5px',
                                color: extractQuality.status === 'warn' ? 'var(--ap-warn)' : 'var(--ap-good)',
                                background: 'var(--ap-panel-soft)',
                                border: `1px solid ${extractQuality.status === 'warn' ? 'var(--ap-warn)' : 'var(--ap-good-border)'}`,
                                borderRadius: 'var(--ap-radius-sm)',
                                padding: '6px 8px',
                                marginBottom: '8px',
                                lineHeight: 1.5,
                              },
                            },
                            h('div', { style: { fontWeight: 700 } }, extractQuality.summary || (extractQuality.status === 'warn' ? '品質提醒' : '品質門控通過')),
                            ...(Array.isArray(extractQuality.warnings) ? extractQuality.warnings : []).map((w, idx) =>
                              h('div', { key: `qw-${idx}`, style: { color: 'var(--ap-ink)', marginTop: '2px' } }, `• ${w}`)
                            )
                          )
                        : null,
                      cardHasBuiltInVoices && extractPrefs.extractVoices
                        ? h(
                            'div',
                            {
                              style: {
                                fontSize: '10.5px',
                                color: 'var(--ap-accent)',
                                background: 'var(--ap-accent-soft)',
                                border: '1px solid var(--ap-accent-border)',
                                borderRadius: 'var(--ap-radius-sm)',
                                padding: '6px 8px',
                                marginBottom: '8px',
                                lineHeight: 1.45,
                              },
                            },
                            '偵測到本角色卡／世界書已內建角色聲線與稱呼規則；若想避免重複或衝突，可取消勾選「多角色語言基因」（萃取時亦會自動鎖定卡片稱呼為最高優先）。'
                          )
                        : null,
                      h(
                        'div',
                        {
                          style: {
                            fontSize: '11px',
                            color: 'var(--ap-muted)',
                            background: 'var(--ap-panel-soft)',
                            border: '1px solid var(--ap-border)',
                            borderRadius: 'var(--ap-radius-sm)',
                            padding: '7px 9px',
                            marginBottom: '8px',
                            lineHeight: 1.5,
                          },
                        },
                        '適用說明：原創／非同人卡可用「僅借文風」，Flash 模型推薦「原文實體脫敏」（0-Token 保留原作者句法），旗艦模型可選「AI 重寫脫敏」；同人／小說卡切到「完整萃取」並可依進度選擇「前 15%／30%」防劇透。若酒館原生「文風參考」已開啟，可依需要單獨關閉此處範例輪轉以避免雙重注入。'
                      ),
                      uploadedBookMeta
                        ? h(
                            'div',
                            {
                              style: {
                                fontSize: '11px',
                                color: 'var(--ap-accent)',
                                marginBottom: '6px',
                                lineHeight: 1.45,
                                wordBreak: 'break-word',
                              },
                            },
                            h('span', null, '已載入：'),
                            rawText(uploadedBookMeta)
                          )
                        : null,
                      h('textarea', {
                        className: 'apf-textarea',
                        value: sampleText,
                        rows: 4,
                        placeholder: '可點「上傳文本 (.txt/.md/.epub)」自動統計節奏並採樣（支援 UTF-8／GBK／Big5 與無 DRM 電子書），或直接貼上一段範文後按上方萃取按鈕…',
                        onChange: (e) => setSampleText(e.target.value),
                        style: {
                          width: '100%',
                          minHeight: '86px',
                          padding: '7px 9px',
                          lineHeight: 1.5,
                          resize: 'vertical',
                        },
                      })
                    )
                  : null,
                activeTab === 'core'
                  ? (() => {
                      const flatCatalogKeys = new Set()
                      for (const g of modelCatalog.groups) {
                        for (const m of (g.models || [])) {
                          flatCatalogKeys.add(JSON.stringify({ provider: g.provider, model: m.id }))
                        }
                      }
                      const selectedInCatalog = !selectedModelKey || flatCatalogKeys.has(selectedModelKey)
                      const catalogModel = selectedModelKey
                        ? modelCatalog.groups
                            .find((g) => g.provider === draft.customModelProvider)
                            ?.models?.find((m) => m.id === draft.customModelId)
                        : null
                      const efforts = (reasoningState.key === selectedModelKey && reasoningState.efforts.length > 0)
                        ? reasoningState.efforts
                        : (catalogModel?.efforts || [])
                      const savedEffort = String(draft.customModelReasoningEffort || '')
                      const savedEffortInList = !savedEffort || efforts.some((ef) => ef.id === savedEffort)
                      const tier2Inactive = draft.nsfwRouting === 'local_only' || draft.tier2 === false

                      return h(
                        'div',
                        {
                          className: 'apf-field is-wide',
                          style: {
                            marginBottom: '10px',
                            opacity: tier2Inactive ? 0.74 : 1,
                            transition: 'opacity 150ms ease',
                          },
                        },
                        h(
                          'div',
                          { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap', marginBottom: '6px' } },
                          h(
                            'div',
                            { style: { display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' } },
                            h('span', { style: { fontSize: '13px', fontWeight: 600, color: 'var(--ap-ink)' } }, '專用校對模型與推理強度（可選）'),
                            tier2Inactive
                              ? h('span', { className: 'apf-pill', style: { color: 'var(--ap-warn)', background: 'var(--ap-warn-soft)', borderColor: 'var(--ap-warn-border)' } }, '僅供文風萃取（自動校對不調用雲端）')
                              : h('span', { className: 'apf-pill', style: { color: 'var(--ap-accent)', background: 'var(--ap-accent-soft)', borderColor: 'var(--ap-accent-border)' } }, '線上校對／萃取')
                          ),
                          h(
                            'button',
                            {
                              type: 'button',
                              disabled: saving || modelCatalog.loading || !modelCatalog.supported,
                              onClick: refreshModelCatalog,
                              className: 'apf-btn',
                              style: {
                                padding: '3px 9px',
                                fontSize: '11px',
                                border: '1px solid var(--ap-border)',
                                background: 'transparent',
                                color: 'var(--ap-muted)',
                              },
                            },
                            modelCatalog.loading ? '讀取中…' : '重新整理模型'
                          )
                        ),
                        h(
                          'div',
                          { className: 'apf-model-row' },
                          h(
                            'select',
                            {
                              'aria-label': '專用校對模型',
                              className: 'apf-select',
                              disabled: saving || (!modelCatalog.supported && !selectedModelKey),
                              value: selectedModelKey,
                              onChange: (e) => {
                                const val = e.target.value
                                if (!val) {
                                  setDraft((prev) => ({
                                    ...prev,
                                    customModelProvider: '',
                                    customModelId: '',
                                    customModelReasoningEffort: '',
                                  }))
                                } else {
                                  const parsed = JSON.parse(val)
                                  setDraft((prev) => ({
                                    ...prev,
                                    customModelProvider: parsed.provider,
                                    customModelId: parsed.model,
                                    customModelReasoningEffort: '',
                                  }))
                                }
                                setStatusMsg('')
                              },
                              style: { flex: '2 1 220px', minWidth: 0, maxWidth: '100%', padding: '6px 8px', cursor: 'pointer' },
                            },
                            h('option', { value: '' }, `跟隨酒館後台模型${hostBgModel ? `（目前：${hostBgModel}）` : ''}`),
                            !selectedInCatalog
                              ? h('option', { value: selectedModelKey }, `${draft.customModelProvider}/${draft.customModelId}（目前清單未列出）`)
                              : null,
                            ...modelCatalog.groups
                              .filter((g) => (g.models || []).length > 0)
                              .map((g) =>
                                h(
                                  'optgroup',
                                  { key: g.provider, label: g.providerName || g.provider },
                                  ...(g.models || []).map((m) => {
                                    const val = JSON.stringify({ provider: g.provider, model: m.id })
                                    return h('option', { key: val, value: val }, m.name || m.id)
                                  })
                                )
                              )
                          ),
                          h(
                            'select',
                            {
                              'aria-label': '專用校對模型推理強度',
                              className: 'apf-select',
                              disabled: saving || !selectedModelKey || (reasoningState.loading && !efforts.length && !savedEffort),
                              value: savedEffort,
                              onChange: (e) => updateField('customModelReasoningEffort', e.target.value),
                              style: { flex: '1 1 130px', minWidth: 0, maxWidth: '100%', padding: '6px 8px', cursor: 'pointer' },
                            },
                            h('option', { value: '' }, reasoningState.loading ? '讀取推理等級…' : '推理：模型預設'),
                            !savedEffortInList
                              ? h('option', { value: savedEffort }, `${savedEffort}（未在清單中找到）`)
                              : null,
                            ...efforts.map((ef) => h('option', { key: ef.id, value: ef.id }, `推理：${ef.name || ef.id}`))
                          )
                        ),
                        h(
                          'div',
                          { style: { fontSize: '11px', color: 'var(--ap-muted)', marginTop: '6px', lineHeight: 1.45 } },
                          modelCatalog.error
                            ? `模型列表讀取失敗：${modelCatalog.error}`
                            : (!modelCatalog.supported
                              ? '目前宿主介面不支援動態列出模型，將沿用酒館設定的後台模型。'
                              : (tier2Inactive
                                ? '目前設定為「全篇純本地」或已關閉 Tier 2：每輪自動校對 0 Token 不呼叫雲端模型，僅在「文風萃取」時使用此設定。'
                                : '可為 Tier 2 局部改寫與文風萃取單獨指定無審查或關閉思考鏈的模型，不影響酒館其他功能。'))
                        )
                      )
                    })()
                  : null,
                activeTab === 'core'
                  ? (() => {
                      const dProv = String(draft.decisionProvider || 'openai-compatible')
                      const dMeta = {
                        'openai-compatible': { base: 'https://nano-gpt.com/api/v1', model: 'perplexity-ai/pplx-decider-v1.3', customUrl: true },
                        'jev-compatible': { base: 'https://nano-gpt.com/api/v1', model: 'jev-1.13.0', customUrl: true },
                        'gemini-compatible': { base: '', model: 'gemini-decision-1', customUrl: true },
                        openai: { base: 'https://api.openai.com/v1', model: 'gpt-6-luna', customUrl: false },
                        jev: { base: 'https://api.typesafe.ai/v1', model: 'jev-1.13.0', customUrl: false },
                        gemini: { base: 'https://generativelanguage.googleapis.com/v1beta', model: 'gemini-decision-1', customUrl: false },
                      }[dProv] || { base: 'https://nano-gpt.com/api/v1', model: 'perplexity-ai/pplx-decider-v1.3', customUrl: true }
                      const dKeyInfo = decisionKeyStatus?.[dProv] || { configured: false, source: 'none', keyName: '' }
                      const dKeyBadgeText = dKeyInfo.configured
                        ? (dKeyInfo.source === 'stored' ? '本插件金鑰：已安全儲存' : `本插件金鑰：環境變數 ${dKeyInfo.keyName}`)
                        : '本插件金鑰：未配置'
                      const dHostBadgeText = hostDecisionStatus?.available
                        ? `宿主決策：已就緒${hostDecisionStatus.model ? ` (${hostDecisionStatus.model})` : ''}`
                        : (hostDecisionStatus?.supported ? '宿主決策：未配置' : '宿主不支援')
                      const showCustomConn = (draft.decisionSource || 'auto') !== 'host'
                      const saveDecisionKey = async (valToSave) => {
                        setDecisionBusy(true)
                        setDecisionTestMsg('')
                        try {
                          const r = await ui.callHost('dsh-tavern-autoproof/set-decision-key', { provider: dProv, value: valToSave })
                          if (r?.ok) {
                            if (r.decisionKeyStatus) setDecisionKeyStatus(r.decisionKeyStatus)
                            setDecisionKeyDraft('')
                            setDecisionTestMsg(valToSave ? '✓ 已更新決策模型金鑰（不會寫入設定 JSON 匯出）' : '✓ 已清除該提供方金鑰')
                          } else {
                            setDecisionTestMsg(`✕ 金鑰更新失敗：${r?.error || '未知錯誤'}`)
                          }
                        } catch (err) {
                          setDecisionTestMsg(`✕ 金鑰更新失敗：${err?.message || String(err)}`)
                        } finally {
                          setDecisionBusy(false)
                        }
                      }
                      const runDecisionTest = async () => {
                        setDecisionBusy(true)
                        setDecisionTestMsg('測試連線中…')
                        try {
                          const r = await ui.callHost('dsh-tavern-autoproof/test-decision', {
                            gameId: gameId || '',
                            config: {
                              decisionSource: draft.decisionSource || 'auto',
                              decisionProvider: dProv,
                              decisionBaseUrl: draft.decisionBaseUrl ?? dMeta.base,
                              decisionModel: draft.decisionModel ?? dMeta.model,
                              decisionTimeoutMs: draft.decisionTimeoutMs ?? 2500,
                              decisionDesensitize: draft.decisionDesensitize !== false,
                            },
                          })
                          if (r?.ok) {
                            setDecisionTestMsg(`✓ 連通｜${r.source === 'host' ? '宿主復用' : '本插件自訂'}｜${r.model}｜${r.ms} ms`)
                          } else {
                            setDecisionTestMsg(`✕ 連線失敗：${r?.error || '請檢查金鑰與接口地址'}`)
                          }
                        } catch (err) {
                          setDecisionTestMsg(`✕ 連線失敗：${err?.message || String(err)}`)
                        } finally {
                          setDecisionBusy(false)
                        }
                      }
                      return h(
                        'div',
                        { className: 'apf-field is-wide', style: { marginBottom: '10px' } },
                        h(
                          'div',
                          { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap', marginBottom: '8px' } },
                          h('span', { style: { fontSize: '13px', fontWeight: 600, color: 'var(--ap-ink)' } }, '決策模型與語意路由（可選）'),
                          h(
                            'div',
                            { style: { display: 'flex', gap: '6px', flexWrap: 'wrap' } },
                            h('span', { className: 'apf-pill', style: { color: hostDecisionStatus?.available ? 'var(--ap-good)' : 'var(--ap-muted)', borderColor: 'var(--ap-border)' } }, dHostBadgeText),
                            h('span', { className: 'apf-pill', style: { color: dKeyInfo.configured ? 'var(--ap-accent)' : 'var(--ap-muted)', borderColor: 'var(--ap-border)' } }, dKeyBadgeText)
                          )
                        ),
                        h(
                          'div',
                          { style: { display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: '8px' } },
                          h(
                            'select',
                            {
                              'aria-label': '決策模型啟用模式',
                              className: 'apf-select',
                              disabled: saving,
                              value: draft.decisionMode || 'auto',
                              onChange: (e) => updateField('decisionMode', e.target.value),
                              style: { flex: '1 1 200px', minWidth: 0, padding: '5px 8px' },
                            },
                            h('option', { value: 'auto' }, '模式：自動（生成前＋後台＋保真）'),
                            h('option', { value: 'pre_only' }, '模式：僅生成前（8 場景＋角色路由）'),
                            h('option', { value: 'post_only' }, '模式：僅後台（AI 味門控＋保真）'),
                            h('option', { value: 'off' }, '模式：關閉')
                          ),
                          h(
                            'select',
                            {
                              'aria-label': '決策模型來源',
                              className: 'apf-select',
                              disabled: saving,
                              value: draft.decisionSource || 'auto',
                              onChange: (e) => updateField('decisionSource', e.target.value),
                              style: { flex: '1 1 210px', minWidth: 0, padding: '5px 8px' },
                            },
                            h('option', { value: 'auto' }, '來源：優先復用宿主，否則本插件自訂'),
                            h('option', { value: 'host' }, '來源：僅復用宿主（敘事阻尼器連線）'),
                            h('option', { value: 'custom' }, '來源：優先本插件自訂連線')
                          )
                        ),
                        h(
                          'div',
                          { style: { display: 'flex', flexWrap: 'wrap', gap: '12px', fontSize: '11.5px', color: 'var(--ap-ink)', marginBottom: showCustomConn ? '8px' : '6px' } },
                          h('label', { style: { display: 'inline-flex', alignItems: 'center', gap: '4px', cursor: 'pointer' } },
                            h('input', { type: 'checkbox', checked: draft.decisionPreRoute !== false, onChange: (e) => updateField('decisionPreRoute', Boolean(e.target.checked)) }),
                            '8 場景＋角色預測'),
                          h('label', { style: { display: 'inline-flex', alignItems: 'center', gap: '4px', cursor: 'pointer' } },
                            h('input', { type: 'checkbox', checked: draft.decisionPostGate !== false, onChange: (e) => updateField('decisionPostGate', Boolean(e.target.checked)) }),
                            '後台隱性 AI 味門控'),
                          h('label', { style: { display: 'inline-flex', alignItems: 'center', gap: '4px', cursor: 'pointer' } },
                            h('input', { type: 'checkbox', checked: draft.decisionFidelityGuard !== false, onChange: (e) => updateField('decisionFidelityGuard', Boolean(e.target.checked)) }),
                            '大改段語意保真裁判')
                        ),
                        showCustomConn
                          ? h(
                              'div',
                              { style: { display: 'flex', flexDirection: 'column', gap: '7px', padding: '8px', borderRadius: 'var(--ap-radius-sm)', background: 'var(--ap-panel-soft)', border: '1px solid var(--ap-border)', marginBottom: '8px' } },
                              h(
                                'div',
                                { style: { display: 'flex', flexWrap: 'wrap', gap: '8px' } },
                                h(
                                  'select',
                                  {
                                    'aria-label': '決策模型協議提供方',
                                    className: 'apf-select',
                                    disabled: saving || decisionBusy,
                                    value: dProv,
                                    onChange: (e) => {
                                      const nextP = e.target.value
                                      const map = {
                                        'openai-compatible': { base: 'https://nano-gpt.com/api/v1', model: 'perplexity-ai/pplx-decider-v1.3' },
                                        'jev-compatible': { base: 'https://nano-gpt.com/api/v1', model: 'jev-1.13.0' },
                                        'gemini-compatible': { base: '', model: 'gemini-decision-1' },
                                        openai: { base: 'https://api.openai.com/v1', model: 'gpt-6-luna' },
                                        jev: { base: 'https://api.typesafe.ai/v1', model: 'jev-1.13.0' },
                                        gemini: { base: 'https://generativelanguage.googleapis.com/v1beta', model: 'gemini-decision-1' },
                                      }[nextP] || { base: '', model: '' }
                                      setDraft((prev) => ({
                                        ...prev,
                                        decisionProvider: nextP,
                                        decisionBaseUrl: map.base,
                                        decisionModel: map.model,
                                      }))
                                      setDecisionTestMsg('')
                                    },
                                    style: { flex: '1 1 200px', minWidth: 0, padding: '5px 8px' },
                                  },
                                  h('option', { value: 'openai-compatible' }, 'OpenAI Decisions 兼容（推薦 NanoGPT）'),
                                  h('option', { value: 'jev-compatible' }, 'Typesafe JEV 兼容接口'),
                                  h('option', { value: 'gemini-compatible' }, 'Gemini Decisions 兼容接口'),
                                  h('option', { value: 'openai' }, 'OpenAI Decisions 官方'),
                                  h('option', { value: 'jev' }, 'Typesafe JEV 官方'),
                                  h('option', { value: 'gemini' }, 'Google Gemini Decisions 官方')
                                ),
                                dMeta.customUrl
                                  ? h('input', {
                                      type: 'text',
                                      'aria-label': '決策模型接口地址',
                                      className: 'apf-input',
                                      placeholder: 'https://nano-gpt.com/api/v1',
                                      value: String(draft.decisionBaseUrl ?? dMeta.base),
                                      onChange: (e) => updateField('decisionBaseUrl', e.target.value),
                                      style: { flex: '2 1 210px', minWidth: 0, padding: '5px 8px' },
                                    })
                                  : null
                              ),
                              h(
                                'div',
                                { style: { display: 'flex', flexWrap: 'wrap', gap: '6px', alignItems: 'center' } },
                                h('input', {
                                  type: 'text',
                                  'aria-label': '決策模型名稱',
                                  className: 'apf-input',
                                  placeholder: 'perplexity-ai/pplx-decider-v1.3',
                                  value: String(draft.decisionModel ?? dMeta.model),
                                  onChange: (e) => updateField('decisionModel', e.target.value),
                                  style: { flex: '2 1 200px', minWidth: 0, padding: '5px 8px' },
                                }),
                                h('button', {
                                  type: 'button',
                                  className: 'apf-btn',
                                  disabled: saving || decisionBusy,
                                  onClick: () => setDraft((prev) => ({ ...prev, decisionProvider: 'openai-compatible', decisionBaseUrl: 'https://nano-gpt.com/api/v1', decisionModel: 'perplexity-ai/pplx-decider-v1.3' })),
                                  style: { padding: '3px 7px', fontSize: '10.5px', border: '1px solid var(--ap-border)', background: 'transparent', color: 'var(--ap-accent)' },
                                }, 'pplx-decider (推薦)'),
                                h('button', {
                                  type: 'button',
                                  className: 'apf-btn',
                                  disabled: saving || decisionBusy,
                                  onClick: () => setDraft((prev) => ({ ...prev, decisionProvider: 'openai-compatible', decisionBaseUrl: 'https://nano-gpt.com/api/v1', decisionModel: 'nvidia/nemotron-3.5-decision-8b' })),
                                  style: { padding: '3px 7px', fontSize: '10.5px', border: '1px solid var(--ap-border)', background: 'transparent', color: 'var(--ap-muted)' },
                                }, 'nemotron-3.5-8b')
                              ),
                              h(
                                'div',
                                { style: { display: 'flex', flexWrap: 'wrap', gap: '6px', alignItems: 'center' } },
                                h('input', {
                                  type: 'password',
                                  autoComplete: 'off',
                                  'aria-label': '決策模型 API Key 或環境變數名',
                                  className: 'apf-input',
                                  placeholder: '輸入 API Key 或環境變數名（如 NANOGPT_API_KEY）',
                                  value: decisionKeyDraft,
                                  onChange: (e) => setDecisionKeyDraft(e.target.value),
                                  style: { flex: '2 1 200px', minWidth: 0, padding: '5px 8px' },
                                }),
                                h('button', {
                                  type: 'button',
                                  className: 'apf-btn',
                                  disabled: saving || decisionBusy || !decisionKeyDraft.trim(),
                                  onClick: () => saveDecisionKey(decisionKeyDraft),
                                  style: { padding: '4px 9px', fontSize: '11px', border: '1px solid var(--ap-accent)', background: 'var(--ap-accent-soft)', color: 'var(--ap-accent)' },
                                }, '儲存金鑰'),
                                dKeyInfo.configured
                                  ? h('button', {
                                      type: 'button',
                                      className: 'apf-btn',
                                      disabled: saving || decisionBusy,
                                      onClick: () => saveDecisionKey(''),
                                      style: { padding: '4px 8px', fontSize: '11px', border: '1px solid var(--ap-border)', background: 'transparent', color: 'var(--ap-muted)' },
                                    }, '清除')
                                  : null
                              ),
                              h(
                                'div',
                                { style: { display: 'flex', flexWrap: 'wrap', gap: '12px', alignItems: 'center', fontSize: '11px', color: 'var(--ap-muted)' } },
                                h('label', { style: { display: 'inline-flex', alignItems: 'center', gap: '5px' } },
                                  '逾時(ms)',
                                  h('input', {
                                    type: 'number',
                                    min: 500,
                                    max: 15000,
                                    step: 100,
                                    className: 'apf-input',
                                    value: Number(draft.decisionTimeoutMs ?? 2500),
                                    onChange: (e) => updateField('decisionTimeoutMs', Number(e.target.value) || 2500),
                                    style: { width: '78px', padding: '3px 6px', fontSize: '11px' },
                                  })
                                ),
                                h('label', { style: { display: 'inline-flex', alignItems: 'center', gap: '4px', cursor: 'pointer', color: 'var(--ap-ink)' } },
                                  h('input', { type: 'checkbox', checked: draft.decisionDesensitize !== false, onChange: (e) => updateField('decisionDesensitize', Boolean(e.target.checked)) }),
                                  'R18 送審脫敏（主模型保留原文）')
                              )
                            )
                          : null,
                        h(
                          'div',
                          { style: { display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center', fontSize: '11px' } },
                          h('button', {
                            type: 'button',
                            className: 'apf-btn',
                            disabled: decisionBusy,
                            onClick: runDecisionTest,
                            style: { padding: '4px 10px', fontSize: '11.5px', border: '1px solid var(--ap-border)', background: 'var(--ap-panel-soft)', color: 'var(--ap-ink)' },
                          }, decisionBusy ? '處理中…' : '測試決策連線'),
                          decisionTestMsg
                            ? h('span', { style: { color: decisionTestMsg.startsWith('✓') ? 'var(--ap-good)' : (decisionTestMsg.startsWith('✕') ? 'var(--ap-bad, #f87171)' : 'var(--ap-muted)'), wordBreak: 'break-word' } }, decisionTestMsg)
                            : h('span', { style: { color: 'var(--ap-muted)' } }, '未配置或逾時時會靜默回退純本地規則，不影響寫作。')
                        )
                      )
                    })()
                  : null,
                h('div', { className: 'apf-fields' }, ...primaryFields.map(renderFieldRow)),
                advancedFields.length > 0
                  ? h(
                      'details',
                      {
                        style: {
                          marginTop: '10px',
                          borderRadius: 'var(--ap-radius-md)',
                          border: '1px solid var(--ap-border)',
                          background: 'var(--ap-panel)',
                          padding: '8px 10px',
                        },
                      },
                      h(
                        'summary',
                        { style: { cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '12px', fontWeight: 650, color: 'var(--ap-muted)', padding: '2px 0' } },
                        apIcon('sliders', 13),
                        h('span', null, `進階調參與觀察門檻（${advancedFields.length} 項，預設已最佳化）`)
                      ),
                      h('div', { className: 'apf-fields', style: { marginTop: '8px' } }, ...advancedFields.map(renderFieldRow))
                    )
                  : null
              )
        ),
        h(
          'div',
          {
            style: {
              marginTop: '8px',
              fontSize: '11px',
              color: storageInfo && storageInfo.ratio >= 0.9
                ? 'var(--ap-bad)'
                : (storageInfo && storageInfo.ratio >= 0.75 ? 'var(--ap-warn)' : 'var(--ap-muted)'),
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: '8px',
              flexWrap: 'wrap',
            },
          },
          storageInfo
            ? h('span', { style: { display: 'inline-flex', alignItems: 'center', gap: '5px' } }, apIcon('db', 13), h('span', null, `儲存：${formatBytes(storageInfo.usedBytes)} / ${formatBytes(storageInfo.maxBytes)}（${Math.round((storageInfo.ratio || 0) * 100)}%）· 已存 ${storageInfo.savedCardCount || 0} 張卡文風`))
            : h('span', null, ''),
          h(
            'div',
            { style: { display: 'flex', gap: '6px', alignItems: 'center' } },
            h('input', {
              ref: importJsonRef,
              type: 'file',
              accept: '.json,application/json',
              onChange: handleImportSettingsChange,
              style: { display: 'none' },
            }),
            h(
              'button',
              {
                type: 'button',
                disabled: saving,
                onClick: handleExportSettings,
                className: 'apf-btn',
                style: { padding: '2px 8px', fontSize: '11px', border: '1px solid var(--ap-border)', background: 'transparent', color: 'var(--ap-muted)' },
              },
              '匯出 JSON'
            ),
            h(
              'button',
              {
                type: 'button',
                disabled: saving,
                onClick: () => importJsonRef.current?.click(),
                className: 'apf-btn',
                style: { padding: '2px 8px', fontSize: '11px', border: '1px solid var(--ap-border)', background: 'transparent', color: 'var(--ap-muted)' },
              },
              '匯入 JSON'
            )
          )
        ),
        statusMsg
          ? h(
              'div',
              {
                style: {
                  marginTop: '8px',
                  padding: '7px 10px',
                  borderRadius: 'var(--ap-radius-sm)',
                  background: statusMsg.startsWith('✓')
                    ? 'var(--ap-good-soft)'
                    : /^(?:正在|已讀取)/.test(statusMsg)
                      ? 'var(--ap-accent-soft)'
                      : 'var(--ap-bad-soft)',
                  border: statusMsg.startsWith('✓')
                    ? '1px solid var(--ap-good-border)'
                    : /^(?:正在|已讀取)/.test(statusMsg)
                      ? '1px solid var(--ap-accent-border)'
                      : '1px solid var(--ap-bad-border)',
                  color: statusMsg.startsWith('✓')
                    ? 'var(--ap-good)'
                    : /^(?:正在|已讀取)/.test(statusMsg)
                      ? 'var(--ap-accent)'
                      : 'var(--ap-bad)',
                  fontSize: '12px',
                },
              },
              statusMsg
            )
          : null,
        h(
          'div',
          { className: 'apf-foot' },
          h(
            'div',
            { className: 'apf-foot-group' },
            h(
              'button',
              {
                type: 'button',
                disabled: saving,
                onClick: handleReset,
                className: 'apf-btn',
                style: {
                  border: '1px solid var(--ap-border)',
                  background: 'transparent',
                  color: 'var(--ap-muted)',
                },
              },
              '恢復預設'
            ),
            gameId
              ? h(
                  'button',
                  {
                    type: 'button',
                    disabled: saving,
                    onClick: handleClearGoldenAnchors,
                    className: 'apf-btn',
                    title: '清空本局已自動採收的黃金段落自舉範例（不影響手動貼上的寫作範例庫）',
                    style: {
                      border: '1px solid var(--ap-border)',
                      background: 'transparent',
                      color: 'var(--ap-muted)',
                    },
                  },
                  '清空自舉範例'
                )
              : null,
            gameId && durableLessons.length > 0
              ? h(
                  'button',
                  {
                    type: 'button',
                    disabled: saving,
                    onClick: handleClearLessons,
                    className: 'apf-btn',
                    title: `目前單卡累積 ${durableLessons.length} 條長期教訓：${durableLessons.map((l) => l.text).join('；')}`,
                    style: {
                      border: '1px solid var(--ap-border)',
                      background: 'transparent',
                      color: 'var(--ap-muted)',
                    },
                  },
                  `清空長期教訓(${durableLessons.length})`
                )
              : null
          ),
          h(
            'div',
            { className: 'apf-foot-group' },
            h(
              'button',
              {
                type: 'button',
                disabled: saving,
                onClick: () => handleSave('global'),
                className: 'apf-btn',
                style: {
                  border: '1px solid var(--ap-accent-border)',
                  background: 'var(--ap-accent-soft)',
                  color: 'var(--ap-accent)',
                },
              },
              '設為全域預設'
            ),
            h(
              'button',
              {
                type: 'button',
                disabled: saving,
                onClick: () => handleSave('game'),
                className: 'apf-btn apf-btn-primary',
                style: {
                  border: '1px solid var(--ap-accent)',
                  background: 'var(--ap-accent)',
                  color: 'var(--ap-accent-ink)',
                },
              },
              apIcon('check', 13),
              h('span', null, '儲存至本角色卡')
            ),
            h(
              'button',
              {
                type: 'button',
                onClick: close,
                className: 'apf-btn',
                style: {
                  border: '1px solid var(--ap-border)',
                  background: 'transparent',
                  color: 'var(--ap-ink)',
                },
              },
              '關閉'
            )
          )
        )
        )
      )
    }

    // v1.21：點「重新校對」立刻出這個窗口——先顯示連續旋轉進度，跑完原地換成報告，失敗也顯示原因
    // mode: 'proof'（強制重校）| 'report'（點擊「校對結果」時立即打開，等待校對完成或讀取報告後切換至報告視圖）
    function ProofRunner({ ui, gameId, turn, close, mode = 'proof' }) {
      ensureAutoProofStyles()
      useLocale()
      useTheme()
      const isReportMode = mode === 'report'
      const [report, setReport] = React.useState(null)
      const [done, setDone] = React.useState(false)
      const [error, setError] = React.useState('')
      const [elapsed, setElapsed] = React.useState(0)
      React.useEffect(() => {
        let alive = true
        const timer = setInterval(() => { if (alive) setElapsed(v => v + 1) }, 1000)
        ;(async () => {
          try {
            const endpoint = isReportMode ? 'dsh-tavern-autoproof/report' : 'dsh-tavern-autoproof/proof'
            const r = await ui.callHost(endpoint, { gameId, turn })
            if (alive) {
              if (isReportMode) {
                setReport(r || null)
              } else {
                setReport(r || { turn, metrics: {}, violations: [], edited: false })
              }
              setDone(true)
            }
          } catch (e) {
            if (alive) setError(String((e && e.message) || e).slice(0, 220))
          }
        })()
        return () => { alive = false; clearInterval(timer) }
      }, [gameId, turn, isReportMode])
      if (error) {
        return h(
          'div',
          shellProps('', { width: 'min(440px, calc(100vw - 24px))', margin: '10vh auto', padding: '18px', maxHeight: 'calc(100dvh - 24px)', overflowY: 'auto' }),
          renderAtmos(),
          h(
            'div',
            { className: 'apf-modal-inner', style: MODAL_INNER_STYLE },
            h(
              'div',
              { className: 'apf-head' },
              h('div', { className: 'apf-head-brand' }, renderBrandLogo(36), h('h3', { className: 'apf-title' }, '澄文 · AutoProof')),
              h('div', { className: 'apf-head-actions' }, h(ThemeSwitch, null), h(LocaleSwitch, null))
            ),
            h('div', { style: { color: 'var(--ap-bad)', fontWeight: 600, fontSize: '13px', marginBottom: '14px', lineHeight: 1.55 } }, h('span', null, '校對失敗：'), rawText(error)),
            h('div', { style: { display: 'flex', justifyContent: 'flex-end' } }, h('button', { type: 'button', onClick: close, className: 'apf-btn' }, '關閉'))
          )
        )
      }
      if (done) return renderReportOverlay(ui, gameId, turn, report, close)

      return h(
        'div',
        shellProps('', { width: 'min(460px, calc(100vw - 24px))', margin: '8vh auto', padding: '20px 20px 22px', textAlign: 'center', maxHeight: 'calc(100dvh - 24px)', overflowY: 'auto' }),
        renderAtmos(),
        h(
          'div',
          { className: 'apf-modal-inner', style: MODAL_INNER_STYLE },
          h('div', { className: 'apf-head-actions', style: { justifyContent: 'flex-end', marginBottom: '2px' } }, h(ThemeSwitch, null), h(LocaleSwitch, null)),
        h(
          'div',
          { className: 'apf-live' },
          h(
            'div',
            { className: 'apf-run-rings' },
            h(
              'svg',
              { className: 'apf-run-ring', width: 96, height: 96, viewBox: '0 0 96 96', 'aria-hidden': 'true' },
              h('circle', { cx: 48, cy: 48, r: 41, fill: 'none', stroke: 'var(--ap-panel-soft)', strokeWidth: 5 })
            ),
            h(
              'svg',
              { className: 'apf-run-ring apf-run-a', width: 96, height: 96, viewBox: '0 0 96 96', 'aria-hidden': 'true' },
              h('circle', { cx: 48, cy: 48, r: 41, fill: 'none', stroke: 'var(--ap-accent)', strokeWidth: 5, strokeLinecap: 'round', strokeDasharray: '102 160' })
            ),
            h(
              'svg',
              { className: 'apf-run-ring apf-run-b', width: 74, height: 74, viewBox: '0 0 74 74', 'aria-hidden': 'true' },
              h('circle', { cx: 37, cy: 37, r: 31, fill: 'none', stroke: 'var(--ap-secondary)', strokeWidth: 3.5, strokeLinecap: 'round', strokeDasharray: '58 140' })
            ),
            h('div', { className: 'apf-run-core' }, renderBrandLogo(38))
          )
        ),
        h('div', { className: 'apf-title', style: { fontSize: '16px' } }, `澄文 · AutoProof 校對中（第 ${turn} 輪）`),
        h('div', { className: 'apf-sub', style: { fontSize: '12px', marginTop: '6px', lineHeight: 1.6 } }, isReportMode ? `已執行 ${elapsed} 秒 · 正在等待本輪校對完成並載入報告` : `已執行 ${elapsed} 秒 · 採用 5 段批次精編與低訊號過濾`),
        h('div', { className: 'apf-live apf-run-beam-track', 'aria-hidden': 'true' }, h('div', { className: 'apf-run-beam' })),
        h(
          'div',
          { className: 'apf-run-stages' },
          h('span', { className: 'apf-run-stage' }, 'Tier 1 本地 0-Token 淨化'),
          h('span', { className: 'apf-run-stage' }, '低訊號段落跳過'),
          h('span', { className: 'apf-run-stage' }, 'Tier 2 批次精修'),
          h('span', { className: 'apf-run-stage' }, '防改壞校驗寫回')
        ),
        h(
          'div',
          {
            style: {
              marginTop: '12px',
              padding: '10px 12px',
              borderRadius: 'var(--ap-radius-md)',
              background: 'var(--ap-surface)',
              border: '1px solid var(--ap-border)',
              fontSize: '11px',
              color: 'var(--ap-muted)',
              lineHeight: 1.55,
              textAlign: 'left',
            },
          },
          '含模型改寫時約需 15 秒～2 分鐘，可先關掉視窗，跑完後點訊息下方「校對結果」查看報告。'
        ),
        h(
          'div',
          { style: { marginTop: '14px', display: 'flex', justifyContent: 'center' } },
          h('button', { type: 'button', onClick: close, className: 'apf-btn', style: { padding: '6px 18px' } }, '背景運行並關閉')
        )
        )
      )
    }


    function openSettingsModal(ui, gameId) {
      if (typeof ui.openOverlay !== 'function') return
      ui.openOverlay({
        gameId,
        dismissible: true,
        render: ({ close }) => h(SettingsOverlay, { ui, gameId, close }),
      })
    }

    const FLAG_LABELS = {
      paired_reversal: '對舉否定揭示',
      omitted_antithesis: '密集對舉句式',
      action_inflation: '動作拆解／頂真',
      soft_dialogue_stage: '對話舞台動作偏高',
      reduplication_cluster: '疊詞量詞群聚',
      soft_suspense_escalation: '懸念加碼模板',
      tidy_ending: '心理頓悟／說教收尾',
      flat_pacing: '句長／段長扁平',
      telling_heavy: '心理直寫偏多',
      dialogue_sandwich: '三明治對話模板',
      dialogue_banter_loop: '冷面互嗆／複讀反問對白模板',
      verb_triple_parallel: '動詞三連排比',
      info_dump_dialogue: '台詞設定百科科普',
      dialogue_ai_tone: '對白書面／AI 腔',
      telegraph_short_paras: '一句一段碎句過高',
      speech_obj_defect: '言說賓語頂替語病',
      syntax_translationese: '敘事句法翻譯腔殼',
      padding_verb_chain: '雙音節膨脹動詞殼',
      isomorphic_rhythm: '相鄰句節拍同構',
      list_prefix_run: '連續同開頭列表感',
      embodied_overload: '生理反應連發過度',
      cohesion_chain: '段落過度平滑承接',
      iso_rhythm: '句拍同構重複',
      opening_monotony: '連續三輪相同開場',
      ledger_metaphor: '帳本算帳腔隱喻',
      vague_mystique_shell: '神秘空指代／空誇',
      detached_echo: '高冷謎語對偶回聲',
      character_aphorism: '格言式評人對偶',
      chronicle_summary: '史官快進流水帳',
      chronicle_montage: '連段史官快進過場',
      action_chain: '動作分鏡流水',
      comma_chain: '單句逗號分句過密',
      degree_abstract: '抽象程度副詞過密',
      soft_degree: '程度副詞反覆出現',
      exact_count: '刻板精確次數／尺度',
      comparative_virtue: '反覆比較級誇飾',
      stray_english: '中文敘事殘留英文',
      soft_negative_turn: '否定轉折句式反覆',
      soft_silence: '沉默補白反覆出現',
      soft_cliche: '成語套話反覆出現',
      soft_turn_back: '冷峻未回頭收尾反覆',
      webnovel_lexicon: '網文模板詞／弱副詞密度',
    }

    const fmtFlags = (arr = []) => arr.map((k) => FLAG_LABELS[k] || k).join('、')

    function renderReportOverlay(ui, gameId, turn, report, close) {
      return h(ReportOverlay, { ui, gameId, turn, initialReport: report, close })
    }

    function ReportOverlay({ ui, gameId, turn, initialReport, close }) {
      ensureAutoProofStyles()
      useLocale()
      useTheme()
      const [report, setReport] = React.useState(initialReport)
      const [undoBusy, setUndoBusy] = React.useState(false)
      const [undoError, setUndoError] = React.useState('')

      const item = (label, value, color, raw) =>
        h(
          'div',
          { key: label + (Array.isArray(value) ? 'arr' : String(value)), className: 'apf-kv' },
          h('span', { className: 'apf-kv-k' }, label),
          h(
            'strong',
            { className: 'apf-kv-v', style: color ? { color } : undefined },
            ...(Array.isArray(value) ? value : [raw ? rawText(String(value ?? '-')) : String(value ?? '-')])
          )
        )

      const section = (title) => h('div', { key: `sec-${title}`, className: 'apf-sec' }, title)


      if (!report) {
        return h(
          'div',
          shellProps('', { width: 'min(520px, calc(100vw - 24px))', margin: '8vh auto', padding: '20px', maxHeight: 'calc(100dvh - 24px)', overflowY: 'auto' }),
          renderAtmos(),
          h(
            'div',
            { className: 'apf-modal-inner', style: MODAL_INNER_STYLE },
            h(
              'div',
              { className: 'apf-head' },
            h('div', { className: 'apf-head-brand' }, renderBrandLogo(38), h('h3', { className: 'apf-title', style: { fontSize: '16px' } }, `澄文 · AutoProof 報告（第 ${turn} 輪）`)),
            h('div', { className: 'apf-head-actions' }, h(ThemeSwitch, null), h(LocaleSwitch, null))
          ),
          h('p', { style: { fontSize: '13px', color: 'var(--ap-muted)', margin: 0 } }, '尚無本輪校對資料，請點擊下方按鈕執行校對。'),
          h(
            'div',
            { className: 'apf-foot', style: { justifyContent: 'flex-end' } },
            h(
              'button',
              {
                type: 'button',
                onClick: () => {
                  close()
                  openSettingsModal(ui, gameId)
                },
                className: 'apf-btn',
                style: {
                  borderColor: 'var(--ap-accent-border)',
                  background: 'var(--ap-accent-soft)',
                  color: 'var(--ap-accent)',
                },
              },
              apIcon('sliders', 13),
              h('span', null, '設定')
            ),
            h(
              'button',
              {
                type: 'button',
                onClick: () => {
                  close()
                  ui.openOverlay({
                    gameId,
                    dismissible: true,
                    render: ({ close: close2 }) => h(ProofRunner, { ui, gameId, turn, close: close2 }),
                  })
                },
                className: 'apf-btn apf-btn-primary',
                style: {
                  border: '1px solid var(--ap-accent)',
                  background: 'var(--ap-accent)',
                  color: 'var(--ap-accent-ink)',
                },
              },
              '立即校對'
            ),
            h(
              'button',
              {
                type: 'button',
                onClick: close,
                className: 'apf-btn',
                style: {
                  border: '1px solid var(--ap-border)',
                  background: 'transparent',
                  color: 'var(--ap-ink)',
                },
              },
              '關閉'
            )
          )
          )
        )
      }

      const m = report.metrics || {}
      const f = report.features || null
      const writeStatus = report.writeOk === true
        ? ('是（已寫回正文' + (report.htmlSalvaged ? '，已保護 HTML' : '') + '）')
        : (report.edited ? '否（寫回失敗／僅本地分析）' : '否（原文保留）')

      const nsfwLabel = report.nsfwRouting === 'local_only'
        ? '全篇純本地（0 Token）'
        : report.nsfwRouting === 'send_all'
          ? '全部送交 Tier 2'
          : `智能分流（留守本地 ${report.nsfwBypassedCount || 0} 段）`

      const rows = [
        section('一、基本寫回與正文指標'),
        item('校對模式 / NSFW 分流', `${report.mode === 'conservative' ? '保守' : report.mode === 'aggressive' ? '積極' : '標準'} / ${nsfwLabel}`),
        item('是否已寫回正文', writeStatus, report.reverted ? 'var(--ap-warn)' : report.writeOk ? 'var(--ap-good)' : undefined),
        item('正文字數 / 段落數', `${m.chars ?? 0} 字 / ${m.paragraphs ?? 0} 段`),
        item('對舉句式 / 每500字密度', `${m.antithesisCount ?? 0} 處（${m.antithesisDensityPer500 ?? 0}/500字）`),
        item('動作拆解 / 疊詞350字峰值', `${m.actionEchoCount ?? 0} 處 / ${m.maxRedupIn350 ?? 0} 處`),
        item('對話伴隨動作比例', m.dialogueActionRatio != null ? `${Math.round(m.dialogueActionRatio * 100)}%` : '-'),
      ]

      if (report.nsfwRouting === 'bypass_local' && (report.nsfwBypassedCount || 0) > 0) {
        const localDone = report.nsfwLocalPolishedCount || 0
        rows.splice(
          2,
          0,
          item(
            'NSFW 分流提醒',
            `本輪有 ${report.nsfwBypassedCount} 段含露骨詞已留守本地（未送 Tier 2 模型，僅本地微修 ${localDone} 段）。若希望由模型潤飾露骨段落，請到「校對設定」將 NSFW 分流改為「全部送交 Tier 2」並搭配「工具調用（失敗退回文字）」。`,
            'var(--ap-warn)'
          )
        )
      }

      if (report.quoteConverted > 0) {
        rows.push(item('雙向引號規範化', `已統一 ${report.quoteConverted} 處引號`))
      }

      const fixes = report.charFixes || []
      const totalFixCount = fixes.reduce((sum, x) => sum + (Number(x.count) || 0), 0)
      if (fixes.length > 0) {
        const fixesSummary = fixes.map(x => `${x.from}→${x.to}×${x.count}`).join('、')
        if (fixes.length > 15 || totalFixCount > 25) {
          rows.push(
            h(
              'details',
              {
                key: 'char-fixes-fold',
                style: {
                  padding: '6px 0',
                  borderBottom: '1px solid var(--ap-border)',
                  fontSize: '13px',
                },
              },
              h(
                'summary',
                { style: { cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'center', color: 'var(--ap-muted)' } },
                h('span', null, '第一層字級與詞組修復'),
                h('span', { style: { color: 'var(--ap-good)', fontSize: '12px', fontWeight: 600 } }, `共 ${fixes.length} 種 / ${totalFixCount} 次（展開明細 ▾）`)
              ),
              h(
                'div',
                {
                  style: {
                    marginTop: '6px',
                    padding: '8px',
                    borderRadius: 'var(--ap-radius-sm)',
                    background: 'var(--ap-panel-soft)',
                    border: '1px solid var(--ap-border)',
                    fontSize: '12px',
                    lineHeight: 1.55,
                    color: 'var(--ap-ink)',
                    wordBreak: 'break-all',
                  },
                },
                rawText(fixesSummary)
              )
            )
          )
        } else {
          rows.push(item('第一層字級與詞組修復', fixesSummary, undefined, true))
        }
      }
      if (f && (f.preCleanedCount || 0) > 0) {
        rows.push(
          item(
            '無損廢話起手預清理（0 Token）',
            `已清 ${f.preCleanedCount} 處（${(f.preCleanedRemoved || []).slice(0, 3).join('、')}）`,
            'var(--ap-good)'
          )
        )
      }
      if (f && ((f.metaLeakRemovedCount || 0) > 0 || (f.metaLeakDetectedCount || 0) > 0 || f.truncatedEnding)) {
        const mlParts = []
        if (f.metaLeakRemovedCount > 0) {
          const toolNote = (f.toolTraceRemovedCount || 0) > 0 ? `（含 ${f.toolTraceRemovedCount} 處工具痕跡）` : ''
          mlParts.push(`已清理 ${f.metaLeakRemovedCount} 條出戲／工具殘留${toolNote}`)
        } else if (f.metaLeakDetectedCount > 0) {
          mlParts.push(`檢出 ${f.metaLeakDetectedCount} 條殘留（僅標記）`)
        }
        if ((f.protectedToolTraceCount || 0) > 0) {
          mlParts.push(`另有 ${f.protectedToolTraceCount} 處帶屬性工具標籤受宿主 HTML 保護（建議並裝 tool-trace-cleaner 於串流層剝離）`)
        }
        if (f.truncatedEnding) {
          mlParts.push(`疑似截斷／未閉合引號（${f.truncatedSample || '結尾異常'}）`)
        }
        rows.push(
          item(
            '後設／工具殘片與截斷防護',
            mlParts.join(' · '),
            f.truncatedEnding ? 'var(--ap-bad)' : ((f.protectedToolTraceCount || 0) > 0 ? 'var(--ap-warn)' : 'var(--ap-good)')
          )
        )
      }
      if (f && f.concentration) {
        const lvlMap = { low: '低（自然）', mid: '中（有痕跡）', high: '高（明顯 AI 味）', severe: '極高' }
        const c = f.concentration
        const dampNote = (c.anchorHits > 0 || c.imperfectionHits > 0)
          ? ` · 具體細節/口語抵銷(${c.anchorHits}/${c.imperfectionHits})`
          : ''
        rows.push(
          item(
            'AI 味綜合濃度評分',
            `${c.score} · ${lvlMap[c.level] || c.level}${dampNote} · 語氣詞 ${c.modalDensity}/千字`,
            c.level === 'low' ? 'var(--ap-good)' : c.level === 'mid' ? 'var(--ap-warn)' : 'var(--ap-bad)'
          )
        )
      }
      if (f && (f.behaviorAdaptActive || (f.modelFamily && f.modelFamily !== 'unknown') || f.dashLimitApplied != null)) {
        const bgNote = (f.modelFamily && f.modelFamily !== 'unknown') ? ` · 後台 ${f.modelFamily}` : ''
        const adaptVal = f.behaviorAdaptActive
          ? `近 3 輪自適應調整（${f.behaviorAdaptSummary || '已平衡'} · 破折號門檻 ${f.dashLimitApplied}/千字）`
          : `基準監測中（破折號門檻 ${f.dashLimitApplied ?? 2}/千字${bgNote}）`
        rows.push(item('純文字行為自適應', adaptVal, f.behaviorAdaptActive ? 'var(--ap-warn)' : undefined))
      }

      const lex = report.localAudit?.lexicon
      if (lex && lex.enabled) {
        rows.push(
          item(
            '網文 AI 模板詞 / 弱化副詞',
            `模板 ${lex.t1Count || 0} 處 · 弱副詞 ${lex.softPerK || 0}/千字`
          )
        )
      }
      const rhy = report.localAudit?.rhythm
      if (rhy && rhy.enabled) {
        const cvStr = `段CV ${rhy.paraCv ?? '-'} / 句CV ${rhy.sentCv ?? '-'}`
        rows.push(item('純本地節奏變異係數', cvStr))
        if (rhy.sensory && rhy.sensory.ratios) {
          const summary = Object.entries(rhy.sensory.ratios)
            .filter(([, v]) => v > 0)
            .map(([k, v]) => `${k}${Math.round(v * 100)}%`)
            .join(' · ')
          if (summary) rows.push(item('六感分佈（純本地）', summary))
        }
      }

      rows.push(section('二、新功能與主動防護應用狀態'))

      if (f) {
        if ((f.turnSectionChars || 0) > 0) {
          const layerTxt = (f.stablePrefixChars || f.dynamicDeltaChars)
            ? `（穩態 ${f.stablePrefixChars || 0} ＋ 動態 ${f.dynamicDeltaChars || 0}）`
            : ''
          rows.push(
            item(
              '生成前注入字數（turnSection）',
              `本輪實注 ${f.turnSectionChars} 字${layerTxt}（上限 ${f.turnSectionBudget || 3400} 字）${f.turnSectionTruncated ? ` · 已依優先序精簡：${(f.turnSectionDropped || []).join('、')}` : ''}`,
              f.turnSectionTruncated ? 'var(--ap-warn)' : 'var(--ap-good)'
            )
          )
        }
        // 1. 正面文風卡
        let styleVal = '未啟用'
        let styleColor = 'var(--ap-muted)'
        if (f.styleCardEnabled) {
          if (f.styleCardChars > 0) {
            const apps = []
            if (f.styleCardGenUsed) apps.push('已注入主模型生成')
            if (f.styleCardTier2Used) apps.push('已帶入本輪 Tier 2 修稿')
            if (!apps.length) {
              apps.push(report.tier2?.ran ? '已待命' : '本輪原文免修；下輪／重Roll生成會注入')
            }
            styleVal = `已啟用（${f.styleCardChars} 字）· ${apps.join(' ＋ ')}`
            if (f.styleDnaOverrideActive && (f.styleDnaOverrideNotes || []).length > 0) {
              styleVal += ` · DNA 優先（${f.styleDnaOverrideNotes.join('／')}）`
            }
            styleColor = (f.styleCardGenUsed || f.styleCardTier2Used) ? 'var(--ap-good)' : 'var(--ap-warn)'
          } else {
            styleVal = '尚未設定內容（可至「正面文風 ✨」上傳小說萃取）'
            styleColor = 'var(--ap-muted)'
          }
        }
        rows.push(item('正面文風錨點（Style Card）', styleVal, styleColor))

        // 1b. 寫作範例確定性輪轉（含場景感知、反漂移與黃金段落自舉）
        let anchorVal = '未啟用'
        let anchorColor = 'var(--ap-muted)'
        const sceneLabels = {
          dialogue: '對白交鋒',
          action: '動作緊張',
          tension: '心理張力',
          intimate: '情感親密',
          atmosphere: '環境氛圍',
          daily: '日常過場',
          conflict: '衝突對峙',
          monologue: '獨白轉場',
        }
        if (f.sampleAnchorsEnabled) {
          if ((f.sampleAnchorsTotal || 0) > 0 || (f.goldenAnchorsCount || 0) > 0) {
            const srcLabel = f.anchorSource === 'self_golden' ? '黃金段落自舉' : '範例庫'
            const totalCnt = f.sampleAnchorsTotal || f.goldenAnchorsCount || 0
            const sceneNote = f.sampleAnchorsScene
              ? ` · 場景對齊「${sceneLabels[f.sampleAnchorsScene] || f.sampleAnchorsScene}」`
              : ''
            const driftNote = f.driftAligned ? ' · 反漂移選段' : ''
            anchorVal = `${srcLabel}收錄 ${totalCnt} 段 · ${f.sampleAnchorsGenUsed > 0 ? `生成前輪轉注入 ${f.sampleAnchorsGenUsed} 段` : '下輪／重Roll起輪轉注入'}${sceneNote}${driftNote}`
            anchorColor = f.sampleAnchorsGenUsed > 0 ? 'var(--ap-good)' : 'var(--ap-warn)'
          } else {
            anchorVal = '尚未設定（可上傳範文，或潔淨回合將自動採收黃金段落）'
          }
        }
        rows.push(item('寫作範例輪轉', anchorVal, anchorColor))

        // 1c. 多角色語言基因卡
        let voiceVal = '未設定'
        let voiceColor = 'var(--ap-muted)'
        if ((f.voiceProfileCount || 0) > 0) {
          const vParts = [`監控 ${f.voiceProfileCount} 位角色`]
          if (f.voiceGenUsed > 0) vParts.push('生成前已注入')
          if ((f.voiceTabooHits || []).length > 0) {
            vParts.push(`誤觸禁忌：${f.voiceTabooHits.map(x => `${x.name}(${x.phrase})`).join('、')}`)
            voiceColor = 'var(--ap-bad)'
          } else {
            vParts.push('未誤觸禁忌詞')
            voiceColor = 'var(--ap-good)'
          }
          if ((f.voiceTicsMissing || []).length > 0) {
            vParts.push(`口癖提醒：${f.voiceTicsMissing.join('、')}`)
          }
          voiceVal = vParts.join(' · ')
        }
        rows.push(item('多角色語言基因卡', voiceVal, voiceColor))

        if (Array.isArray(f.activeCastNames) && f.activeCastNames.length > 0) {
          const castList = f.activeCastNames.map((nm) => `${nm}(${f.activeCastTtls?.[nm] ?? '?'}輪)`).join('、')
          const driftTxt = (f.voiceDriftEscalated || []).length > 0 ? ` · ⚠️ 連輪語氣漂移：${f.voiceDriftEscalated.join('、')}` : ''
          rows.push(item(
            '在場角色跨輪 TTL',
            `${castList}${driftTxt}`,
            (f.voiceDriftEscalated || []).length > 0 ? 'var(--ap-warn)' : 'var(--ap-good)'
          ))
        }

        // 1d. 文風白名單掩碼
        rows.push(
          item(
            '文風白名單豁免',
            (f.whitelistRuleCount || 0) > 0
              ? `已登記 ${f.whitelistRuleCount} 條（本輪掃描豁免 ${f.whitelistMaskedChars || 0} 字）`
              : '未登記（所有寫法皆參與掃描）',
            (f.whitelistMaskedChars || 0) > 0 ? 'var(--ap-good)' : 'var(--ap-muted)'
          )
        )

        // 2. Verbalized Sampling
        const drSummary = f.decisionRoute
        const djSummary = f.decisionJudge
        if (drSummary || djSummary || (f.decisionMode && f.decisionMode !== 'off')) {
          const dParts = []
          if (drSummary?.ok) {
            dParts.push(`前路由：${sceneLabels[drSummary.sceneKind] || drSummary.sceneKind || '未指定'}${drSummary.focusChar ? `/${drSummary.focusChar}` : ''}`)
          } else if (drSummary?.attempted) {
            dParts.push('前路由回退本地')
          }
          if (djSummary?.ok) {
            dParts.push(`後門控 AI 味 ${Math.round((djSummary.hiddenAiProb || 0) * 100)}%`)
          } else if (djSummary?.attempted) {
            dParts.push('後門控回退本地')
          }
          if ((djSummary?.fidelityChecked || 0) > 0) {
            dParts.push(`保真抽檢 ${djSummary.fidelityChecked} 段（攔截 ${djSummary.fidelityRejected || 0} 段）`)
          }
          const dAnyOk = Boolean(drSummary?.ok || djSummary?.ok || (djSummary?.fidelityChecked || 0) > (djSummary?.fidelityErrors || 0))
          const dAnyErr = Boolean((drSummary?.attempted && !drSummary?.ok) || (djSummary?.attempted && !djSummary?.ok) || (djSummary?.fidelityErrors || 0) > 0)
          rows.push(
            item(
              '決策模型介入狀態',
              dParts.length ? dParts.join(' · ') : '本輪待命（未觸發或無大改段）',
              dAnyErr ? 'var(--ap-warn)' : (dAnyOk ? 'var(--ap-good)' : 'var(--ap-muted)')
            )
          )
        }

        let vsVal = '未開啟（預設關閉）'
        let vsColor = 'var(--ap-muted)'
        if (f.verbalizedSampling) {
          if (f.verbalizedSamplingAutoPaused) {
            vsVal = '已開啟（近期偵測到取樣外洩至正文，已自動熔斷暫停注入）'
            vsColor = 'var(--ap-warn)'
          } else if (f.verbalizedSamplingGenInjected) {
            vsVal = '已開啟（本輪生成前已於動態導航層注入 2 行強制取樣任務）'
            vsColor = 'var(--ap-good)'
          } else if (f.turnSectionTruncated && (f.turnSectionDropped || []).includes('Verbalized Sampling')) {
            vsVal = '已開啟（本輪因字數預算上限遭裁減）'
            vsColor = 'var(--ap-warn)'
          } else {
            vsVal = '已開啟（本輪未經生成前注入，如手動重校或重啟後首輪）'
          }
        }
        if ((f.vsLeakRemovedCount || 0) > 0) {
          vsVal += ` · 本輪已清理 ${f.vsLeakRemovedCount} 行外洩取樣草稿`
          vsColor = 'var(--ap-warn)'
        }
        rows.push(
          item(
            'Verbalized Sampling（破套路）',
            vsVal,
            vsColor
          )
        )

        // 3. 實體專有名詞鎖
        let entityVal = '已關閉'
        let entityColor = 'var(--ap-muted)'
        if (f.entityLockMode !== 'off') {
          const scope = `監控 ${f.entityLockRuleCount} 條（自訂 ${f.entityLockCustomCount} / 卡面 ${f.entityLockCardCount}）`
          if (f.entityLockTotal > 0) {
            const detail = (f.entityLockDetail || []).map(x => `${x.from}→${x.to}×${x.count}`).join('、')
            entityVal = `已訂正 ${f.entityLockTotal} 處（${detail}）｜${scope}`
            entityColor = 'var(--ap-good)'
          } else {
            entityVal = `${scope} · 本輪無專名詞錯寫`
          }
        }
        rows.push(item('實體專有名詞鎖', entityVal, entityColor))

        // 4. 知而不言邊界
        const ugLabels = { off: '關閉', report: '僅標記', adaptive: '自適應', always: '每輪注入' }
        let ugVal = '關閉'
        let ugColor = 'var(--ap-muted)'
        if (f.utteranceGateMode !== 'off') {
          const modeTxt = ugLabels[f.utteranceGateMode] || f.utteranceGateMode
          const genTxt = f.utteranceGateGenInjected ? '（生成前已注入）' : ''
          if (f.infoDumpCount > 0) {
            const samp = (f.infoDumpSamples || []).slice(0, 1).join('')
            ugVal = `${modeTxt}${genTxt} · 檢出 ${f.infoDumpCount} 處科普${samp ? `（${samp}）` : ''}`
            ugColor = 'var(--ap-warn)'
          } else {
            ugVal = `${modeTxt}${genTxt} · 本輪台詞自然（未見設定科普）`
          }
        }
        rows.push(item('知而不言邊界（防念設定集）', ugVal, ugColor))

        if (f.povLeakMode && f.povLeakMode !== 'off') {
          const modeTxt = ugLabels[f.povLeakMode] || f.povLeakMode
          const genTxt = f.povLeakGenInjected ? '（生成前已注入外顯邊界）' : ''
          let povVal = `${modeTxt}${genTxt} · 視角乾淨`
          let povColor = undefined
          if ((f.povLeakCount || 0) > 0) {
            const samp = (f.povLeakSamples || []).slice(0, 1).join('')
            povVal = `${modeTxt}${genTxt} · 檢出 ${f.povLeakCount} 處讀心／全知報幕${samp ? `（${samp}）` : ''}`
            povColor = 'var(--ap-warn)'
          }
          rows.push(item('視角與心理邊界（ADR-0083）', povVal, povColor))
        }

        // 5. 高頻動作冷卻池 & StoryScope 敘事結構
        const turnActions = (f.turnMicroActions || []).map(x => `${x.word}×${x.count}`).join('、')
        const cdInjected = (f.cooldownInjected || []).join('、')
        const cdMode = f.cooldownMode === 'off' ? '關閉' : f.cooldownMode === 'report' ? '僅統計' : '自動冷卻'
        const cdParts = [cdMode]
        cdParts.push(turnActions ? `本輪命中：${turnActions}` : '本輪未見高頻動作套詞')
        if (cdInjected) cdParts.push(`冷卻中：${cdInjected}`)
        rows.push(item('跨輪高頻動作冷卻池', cdParts.join(' · '), cdInjected ? 'var(--ap-warn)' : undefined))

        const turnStruct = fmtFlags(f.turnStructuralFlags || [])
        const recurStruct = fmtFlags(f.structuralRecurring || [])
        const nsMode = f.narrativeSteeringMode === 'off' ? '關閉' : f.narrativeSteeringMode === 'report' ? '僅統計' : '自動糾偏'
        const nsParts = [nsMode]
        nsParts.push(turnStruct ? `本輪檢出：${turnStruct}` : '本輪結構正常')
        if (recurStruct) nsParts.push(`跨輪提醒中：${recurStruct}`)
        rows.push(item('敘事結構指紋（StoryScope）', nsParts.join(' · '), recurStruct ? 'var(--ap-warn)' : undefined))

        if (f.openingKind || f.endingKind) {
          const openMap = { dialogue: '對白破題', weather_time: '景物／時間起手', character_micro: '人物微動作起手', action: '動作切入', other: '一般敘事' }
          const endMap = { dialogue_hook: '對白鉤子', ellipsis_hang: '省略號懸停', rhetorical_question: '反問句', tidy_summary: '心理總結', sensory_action: '具體動作／感官' }
          const openTxt = f.openingMonotony
            ? `${openMap[f.openingKind] || f.openingKind} · ⚠️ 連 3 輪相同開場`
            : (openMap[f.openingKind] || f.openingKind || '—')
          const endTxt = f.endingKind
            ? (f.endingMonotony ? `${endMap[f.endingKind] || f.endingKind} · ⚠️ 連 3 輪相同收尾` : (endMap[f.endingKind] || f.endingKind))
            : ''
          rows.push(item(
            '本輪開場／結尾類型',
            endTxt ? `開場：${openTxt} ｜ 收尾：${endTxt}` : openTxt,
            (f.openingMonotony || f.endingMonotony) ? 'var(--ap-warn)' : undefined
          ))
        }

        if (f.driftActive || (f.resolvedHabits || []).length > 0 || (f.escalatedHabits || []).length > 0 || (f.burstCooldown || []).length > 0) {
          const srcTxt = f.driftSource === 'style_card' ? '對齊文風卡' : (f.driftSource === 'session_anchor' ? '對齊會話原點' : '多輪追蹤中')
          const parts = [f.driftActive ? `${srcTxt}：${f.driftSummary || '綠區穩定'}` : '多輪樣本累積中']
          if ((f.resolvedHabits || []).length > 0) parts.push(`已收斂撤除 ${f.resolvedHabits.length} 項`)
          if ((f.escalatedHabits || []).length > 0) parts.push(`升級進 VS ${f.escalatedHabits.length} 項`)
          if ((f.burstCooldown || []).length > 0) parts.push(`跨輪爆發冷卻：${f.burstCooldown.join('、')}`)
          rows.push(item(
            '多輪文風恆溫器（EWMA）',
            parts.join(' · '),
            (f.driftIsGreen === false || (f.escalatedHabits || []).length > 0) ? 'var(--ap-warn)' : 'var(--ap-good)'
          ))
        }

        if (f.pacingMode && f.pacingMode !== 'off') {
          const stateMap = { balanced: '綠區平衡', stagnation: '⚠️ 偵測停滯（提醒注入新變因）', recovery: '🌿 高壓緩衝期（提醒日常留白）' }
          const pTxt = [
            stateMap[f.pacingState || 'balanced'] || f.pacingState,
            f.pacingNovelty != null ? `新穎度 ${Math.round(f.pacingNovelty * 100)}%` : '',
            f.pacingGenInjected ? '生成前已提醒' : '',
          ].filter(Boolean).join(' · ')
          rows.push(item(
            '敘事張力波形（Pacing）',
            pTxt,
            f.pacingState === 'stagnation' ? 'var(--ap-warn)' : (f.pacingState === 'recovery' ? 'var(--ap-accent)' : 'var(--ap-good)')
          ))
        }

        // 6. 碎句／稀釋／語病補充掃描
        const deepNotes = []
        if (f.oneSentenceParas && f.oneSentenceParas.total >= 12) {
          deepNotes.push(`一句一段 ${Math.round((f.oneSentenceParas.ratio || 0) * 100)}%`)
        }
        if (f.dilution) {
          deepNotes.push(`的字 ${f.dilution.dePerSent}/句 · bigram重複 ${Math.round((f.dilution.bigramRate || 0) * 100)}%`)
        }
        if ((f.speechObjDefectsCount || 0) > 0) {
          deepNotes.push(`言說賓語語病 ${f.speechObjDefectsCount} 處`)
        }
        if (deepNotes.length > 0) {
          rows.push(item('深度稀釋與語病掃描', deepNotes.join(' · '), (f.speechObjDefectsCount || 0) > 0 ? 'var(--ap-warn)' : undefined))
        }
        const extraDiag = []
        if ((f.isomorphicPairs || 0) > 0 || (f.isomorphicTriples || 0) > 0) {
          extraDiag.push(`句構同構 ${f.isomorphicPairs} 組(三連 ${f.isomorphicTriples})`)
        }
        if ((f.listPrefixRuns || 0) > 0) extraDiag.push(`列表同字開頭 ${f.listPrefixRuns} 組`)
        if ((f.translationeseCount || 0) > 0) extraDiag.push(`句法翻譯腔／膨脹詞 ${f.translationeseCount} 處`)
        if ((f.synonymSwapWindows || 0) > 0) extraDiag.push(`刻意換詞窗 ${f.synonymSwapWindows}`)
        if (f.mtldEstimate != null) extraDiag.push(`MTLD ${f.mtldEstimate}`)
        if ((f.maxCohesionChain || 0) >= 6) extraDiag.push(`過渡連環 ${f.maxCohesionChain} 段`)
        if (f.embodiedOverload) extraDiag.push(`生理詞連發 ${f.embodiedHits} 處`)
        if (extraDiag.length > 0) {
          rows.push(item('句拍／翻譯腔／StoryScope+', extraDiag.join(' · ')))
        }
        if ((f.addressWarnings || []).length > 0) {
          const aw = f.addressWarnings.map(w => `${w.baseName}（${Object.entries(w.counts).map(([k, v]) => `${k}×${v}`).join('/')}）`).join('；')
          rows.push(item('稱謂變體混用提醒', aw, 'var(--ap-warn)'))
        }
      } else {
        // 兼容舊版歷史報告
        if (report.entityLockFixes > 0) {
          rows.push(item('實體專有名詞鎖訂正', `自動修正 ${report.entityLockFixes} 處`))
        }
        if (report.localAudit?.infoDump?.count > 0) {
          const samples = (report.localAudit.infoDump.samples || []).slice(0, 2).join('｜')
          rows.push(item('台詞設定科普警示', `${report.localAudit.infoDump.count} 處${samples ? `（${samples}）` : ''}`))
        }
        if ((report.localAudit?.cooldownWords || []).length) {
          rows.push(item('高頻動作冷卻池', report.localAudit.cooldownWords.join('、')))
        }
        if ((report.localAudit?.structuralRecurring || []).length) {
          rows.push(item('敘事結構提醒（StoryScope）', fmtFlags(report.localAudit.structuralRecurring)))
        }
      }

      if ((report.recurringStyleKeys || []).length) {
        rows.push(item('跨輪重複句式習慣', fmtFlags(report.recurringStyleKeys)))
      }

      rows.push(section('三、局部精編與 Tier 2 執行明細'))
      if (f) {
        const pdMode = f.protectDialogueMode || 'smart'
        const pdTxt = pdMode === 'off'
          ? `關閉（對白皆交由 Tier 2 檢查 · 本輪送校 ${f.dialogueReleasedCount || 0} 段）`
          : pdMode === 'strict'
            ? `嚴格跳過（已完全保護 ${report.dialogueProtectedCount || 0} 段對白）`
            : `智能放行（已護短口癖 ${report.dialogueProtectedCount || 0} 段 · 放行 AI 腔對白送修 ${f.dialogueReleasedCount || 0} 段）`
        rows.push(item('對話與口癖保護區', pdTxt, (f.dialogueReleasedCount || 0) > 0 ? 'var(--ap-good)' : undefined))
      } else if (report.dialogueProtectedCount > 0) {
        rows.push(item('對話口癖保護區', `已跳過 ${report.dialogueProtectedCount} 段`))
      }
      if (report.rewriteCandidates != null) {
        rows.push(item('候選問題 / 送校段落', `${report.rewriteCandidates} 項 / ${report.targetSegments ?? 0} 段`))
      }
      if (report.tier2 && report.tier2.ran) {
        const guardInfo = report.tier2.guardRejected ? `，防幻覺退回 ${report.tier2.guardRejected} 段` : ''
        const bonInfo = report.tier2.bestOfNRuns ? `，Best-of-N 擇優 ${report.tier2.bestOfNRuns} 次（勝出 ${report.tier2.bestOfNWins || 0} 次）` : ''
        const retryInfo = report.tier2.lazyRetries ? `，照抄糾偏重試 ${report.tier2.lazyRetries} 次` : ''
        const extraGuardInfo = [
          report.tier2.dedupReverted ? `跨段去重退回 ${report.tier2.dedupReverted} 段` : '',
          report.tier2.deletionGuardTripped ? '已觸發刪減比例護欄' : '',
          (report.tier2.batchCalls || 0) > 0 ? `批次合併 ${report.tier2.batchCalls} 次` : '',
          (report.tier2.sentenceWindowSegs || 0) > 0 ? `句級切片 ${report.tier2.sentenceWindowSegs} 段` : '',
          (report.tier2.fullParagraphSegs || 0) > 0 ? `整段重組 ${report.tier2.fullParagraphSegs} 段` : '',
          (report.tier2.flatteningBlocked || 0) > 0 ? `防文采退化攔截 ${report.tier2.flatteningBlocked} 次` : '',
          (report.tier2.fallbackSingles || 0) > 0 ? `單段兜底 ${report.tier2.fallbackSingles} 段` : '',
          (report.tier2.skippedLowSignal || 0) > 0 ? `略過低訊號 ${report.tier2.skippedLowSignal} 段` : '',
        ].filter(Boolean).join('、')
        rows.push(
          item(
            '第二層局部校對狀態',
            report.tier2.error
              ? `異常：${report.tier2.error}`
              : `完成（處理 ${report.tier2.segments} 段${guardInfo}${bonInfo}${retryInfo}${extraGuardInfo ? `，${extraGuardInfo}` : ''}）`,
            report.tier2.error ? 'var(--ap-bad)' : 'var(--ap-good)'
          )
        )
        rows.push(
          item(
            'Tier 2 精編增強策略',
            [
              report.tier2.targetedSpans > 0
                ? `病灶定位 ${report.tier2.targetedSpans} 處（已實質消除 ${report.tier2.spansFixed ?? 0} 處）`
                : '精準定位待命',
              report.tier2.contrastiveExemplarsUsed ? '對照範例已按需附帶' : '未開對照範例',
              report.tier2.styleCardUsed ? '已參照正面文風卡' : '未帶正面文風卡',
            ].join(' · ')
          )
        )
        if (report.tier2.bgModel) {
          const srcLabel = report.tier2.modelSource === 'custom'
            ? '（插件專用）'
            : (report.tier2.modelSource === 'host' ? '（跟隨酒館後台）' : '')
          const effLabel = report.tier2.reasoningEffort ? ` · 推理=${report.tier2.reasoningEffort}` : ''
          rows.push(item('Tier 2 使用模型', `${report.tier2.bgModel}${srcLabel}${effLabel}`))
        }
        if (report.tier2.errorCode === 'REASONING_ONLY') {
          rows.push(
            item(
              '純思考無正文提醒',
              '所選校對模型將輸出額度全耗在思考過程，建議到「校對設定」調低推理強度（如 low／minimal）或改用非推理模型。',
              'var(--ap-warn)'
            )
          )
        }
        if (report.tier2.route) {
          const routeName = report.tier2.route === 'tool' ? '工具調用' : report.tier2.route === 'tool_then_text' ? '工具調用（失敗退回文字）' : '一般文字'
          const fb = report.tier2.routeFallbacks ? `，退回文字 ${report.tier2.routeFallbacks} 次` : ''
          rows.push(item('Tier 2 輸出方式', routeName + fb))
          rows.push(item('改寫成功 / 有改動 / 失敗', `${report.tier2.applied ?? 0} / ${report.tier2.changed ?? 0} / ${(report.tier2.failedSegments || []).length} 段`))
        }
        const tm = report.tier2.timing
        if (tm && tm.tier2Ms > 0) {
          const sec = (ms) => `${(ms / 1000).toFixed(1)}s`
          const parts = [
            `總計 ${sec(tm.tier2Ms)}`,
            `請求 ${tm.llmCalls || 0} 次`,
            tm.avgTtftMs > 0 ? `首字/思考 ${sec(tm.avgTtftMs)}` : '',
            tm.batchProfile ? `策略=${tm.batchProfile}` : '',
            tm.keepHits > 0 ? `零複製保留 ${tm.keepHits} 段` : '',
          ].filter(Boolean)
          rows.push(item('Tier 2 耗時分析', parts.join(' · ')))
          if (tm.reasoningRatio >= 0.55 && tm.tier2Ms >= 6000) {
            rows.push(
              item(
                '思考耗時偏高提醒',
                `思考階段約佔單次請求 ${Math.round(tm.reasoningRatio * 100)}%（平均 ${sec(tm.avgReasoningMs)}）；若希望明顯提速，可在「校對設定 → 專用校對模型」嘗試將推理強度設為 low 或 medium。`,
                'var(--ap-warn)'
              )
            )
          }
        }
        const nsfwAtt = report.tier2.nsfwAttempted || 0
        const nsfwRew = report.tier2.nsfwRewritten || 0
        const nsfwUnc = report.tier2.nsfwUnchanged || 0
        const nsfwRef = report.tier2.nsfwRefused || 0
        const nsfwIso = report.tier2.nsfwIsolated || 0
        if (nsfwAtt > 0) {
          const isoTxt = nsfwIso > 0 ? `（批次隔離單送 ${nsfwIso} 段）` : ''
          rows.push(
            item(
              '含露骨詞段落',
              `已送審 ${nsfwAtt} 段${isoTxt}｜改寫成功 ${nsfwRew} / 原樣未改 ${nsfwUnc} / 拒答攔截 ${nsfwRef}`
            )
          )
        } else if (report.tier2.nsfwRewritten != null) {
          rows.push(item('含露骨詞段落改寫成功', `${nsfwRew} 段`))
        }
        if (report.nsfwRouting === 'send_all' && nsfwRef > 0) {
          const localFb = report.nsfwLocalPolishedCount || 0
          rows.push(
            item(
              'NSFW 模型拒答／審查攔截',
              `有 ${nsfwRef} 段露骨內容遭後台模型拒答或審查攔截${localFb > 0 ? `（已自動執行本地兜底微修 ${localFb} 段）` : '（已保留原文防覆蓋）'}，建議切換「工具調用 submit_proofread」或改用無審查／破限模型。`,
              'var(--ap-warn)'
            )
          )
        }
        if (report.nsfwRouting === 'send_all' && nsfwUnc > 0 && nsfwRew === 0) {
          rows.push(
            item(
              'NSFW 原樣未改提示',
              `後台模型已接收 ${nsfwUnc} 段露骨段落但原文照抄返回（無實質改動），建議改用「工具調用（失敗退回文字）」或將校對力道調為「積極模式」。`,
              'var(--ap-warn)'
            )
          )
        }
        if (report.nsfwRouting === 'send_all' && report.tier2.route === 'text' && nsfwAtt > 0 && nsfwRew === 0) {
          rows.push(
            item(
              'NSFW 通道建議',
              '目前使用「一般文字」通道且露骨段落 0 段改寫成功，建議在「校對設定」將「Tier 2 輸出方式」改為「工具調用（失敗退回文字）」以提升通過率。',
              'var(--ap-warn)'
            )
          )
        }
      } else {
        const skipMap = {
          'no-issues': '未觸發（本輪未命中需改寫問題，保留原文）',
          'too-short': '未觸發（本輪正文過短，不送交改寫）',
          'local-only': '純本地模式（僅執行本地確定性微修）',
          'low-signal-filtered': `略過 ${report.tier2?.skippedLowSignal || 0} 段低訊號段（無確診病灶，節省 100% Tier 2 Token）`,
          'clean-streak-bypass': `多輪潔淨連勝免審（EWMA 綠區，節省 100% Tier 2 Token）`,
          'decision-soft-skip': '決策模型判定潔淨，軟放行略過 Tier 2（省 100% 校對 Token）',
          'all-filtered': '全部命中段均受對話保護或留守本地，未送線上模型',
        }
        rows.push(item('第二層局部校對狀態', skipMap[report.tier2?.skipReason] || '本輪未啟動 Tier 2'))
      }
      if (report.tier2 && (report.tier2.nsfwPreview || []).length) {
        report.tier2.nsfwPreview.forEach((p, i) => {
          rows.push(item(`NSFW 改寫預覽 ${i + 1}（前）`, p.before, undefined, true))
          rows.push(item(`NSFW 改寫預覽 ${i + 1}（後）`, p.after, undefined, true))
        })
      }

      const violationText = (report.violations || []).length
        ? '觀察到的候選／指標（不代表每項都會改寫）：' + report.violations.map(v => v.label).join('；')
        : '沒有觀察到候選問題。'

      const renderConcentrationCard = () => {
        const c = f?.concentration || null
        const score = c ? Math.max(0, Math.min(1, Number(c.score) || 0)) : 0
        const lvl = c?.level || 'low'
        const lvlMap = { low: '低（自然真人筆感）', mid: '中（有模板痕跡）', high: '高（明顯 AI 味）', severe: '極高（建議重校）' }
        const ringColor = lvl === 'low' ? 'var(--ap-good)' : lvl === 'mid' ? 'var(--ap-warn)' : 'var(--ap-bad)'
        const ringStroke = lvl === 'low' ? 'url(#apf-ring-grad)' : ringColor
        const radius = 26
        const circ = 2 * Math.PI * radius
        const dashOffset = circ * (1 - score)
        const subDesc = c
          ? `具體細節/口語抵銷 (${c.anchorHits || 0}/${c.imperfectionHits || 0}) · 語氣詞 ${c.modalDensity ?? 0}/千字`
          : `第 ${turn} 輪校對完成 · ${report.writeOk ? '已寫回正文' : '保留原文'}`
        const pills = []
        if ((report.tier2?.batchCalls || 0) > 0) pills.push(`${report.tier2.batchCalls} 批合併`)
        if ((report.tier2?.sentenceWindowSegs || 0) > 0) pills.push(`句級切片 ${report.tier2.sentenceWindowSegs} 段`)
        if ((report.tier2?.fullParagraphSegs || 0) > 0) pills.push(`整段重組 ${report.tier2.fullParagraphSegs} 段`)
        if ((report.tier2?.flatteningBlocked || 0) > 0) pills.push(`防文采退化攔截 ${report.tier2.flatteningBlocked} 次`)
        if (report.tier2?.cleanStreakBypassed) pills.push('連勝免審省流')
        else if ((report.tier2?.skippedLowSignal || 0) > 0) pills.push(`略過空轉 ${report.tier2.skippedLowSignal} 段`)
        if ((report.nsfwBypassedCount || 0) > 0) pills.push(`NSFW留本地 ${report.nsfwBypassedCount}段`)
        if ((report.tier2?.nsfwIsolated || 0) > 0) pills.push(`NSFW隔離單送 ${report.tier2.nsfwIsolated}段`)
        if ((f?.metaLeakRemovedCount || 0) > 0) pills.push(`清理殘留 ${f.metaLeakRemovedCount}`)
        const heroDr = f?.decisionRoute
        const heroDj = f?.decisionJudge
        if (heroDj?.softSkip) pills.push('決策軟放行省流')
        else if (heroDj?.vetoBypass) pills.push('決策否決免審')
        else if ((heroDj?.fidelityRejected || 0) > 0) pills.push(`決策攔截偏移 ${heroDj.fidelityRejected}段`)
        else if (heroDj?.tier2Steered) pills.push('決策加強修稿')
        else if (heroDr?.ok || heroDj?.ok || (heroDj?.fidelityChecked || 0) > 0) pills.push('決策模型已介入')
        else if (heroDr?.attempted || heroDj?.attempted) pills.push('決策回退本地')
        if (report.reverted) pills.push('已還原鎖定')
        else if (report.canUndo) pills.push(report.sessionOnlyUndo ? '僅本次會話可還原' : '可一鍵還原')

        return h(
          'div',
          { className: 'apf-hero' },
          h(
            'div',
            { style: { display: 'flex', alignItems: 'center', gap: '14px', minWidth: 0, flex: '1 1 200px' } },
            c
              ? h(
                  'div',
                  { style: { position: 'relative', width: '64px', height: '64px', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 } },
                  h(
                    'svg',
                    { width: 64, height: 64, viewBox: '0 0 64 64', style: { transform: 'rotate(-90deg)' } },
                    h(
                      'defs',
                      null,
                      h(
                        'linearGradient',
                        { id: 'apf-ring-grad', x1: '0%', y1: '0%', x2: '100%', y2: '100%' },
                        h('stop', { offset: '0%', stopColor: 'var(--ap-accent)' }),
                        h('stop', { offset: '100%', stopColor: 'var(--ap-secondary)' })
                      )
                    ),
                    h('circle', { cx: 32, cy: 32, r: radius, fill: 'none', stroke: 'var(--ap-panel-soft)', strokeWidth: 6 }),
                    h('circle', {
                      cx: 32,
                      cy: 32,
                      r: radius,
                      fill: 'none',
                      stroke: ringStroke,
                      strokeWidth: 6,
                      strokeLinecap: 'round',
                      strokeDasharray: circ.toFixed(1),
                      strokeDashoffset: dashOffset.toFixed(1),
                      style: { transition: 'stroke-dashoffset 0.55s ease-out' },
                    })
                  ),
                  h(
                    'span',
                    { style: { position: 'absolute', fontSize: '13px', fontWeight: 800, fontVariantNumeric: 'tabular-nums', color: ringColor } },
                    score.toFixed(2)
                  )
                )
              : null,
            h(
              'div',
              { style: { minWidth: 0 } },
              h(
                'div',
                { style: { fontSize: '13.5px', fontWeight: 750, color: c ? ringColor : 'var(--ap-ink)' } },
                c ? `AI 味綜合濃度：${lvlMap[lvl] || lvl}` : '校對摘要'
              ),
              h('div', { style: { fontSize: '11px', color: 'var(--ap-muted)', marginTop: '3px', lineHeight: 1.45 } }, subDesc)
            )
          ),
          pills.length
            ? h(
                'div',
                { style: { display: 'flex', flexWrap: 'wrap', gap: '6px' } },
                ...pills.map((txt, idx) => {
                  const warnPill = idx === pills.length - 1 && report.reverted
                  return h(
                    'span',
                    {
                      key: `pill-${idx}`,
                      className: 'apf-pill',
                      style: {
                        background: warnPill ? 'var(--ap-warn-soft)' : 'var(--ap-accent-soft)',
                        color: warnPill ? 'var(--ap-warn)' : 'var(--ap-accent)',
                        borderColor: warnPill ? 'var(--ap-warn-border)' : 'var(--ap-accent-border)',
                      },
                    },
                    txt
                  )
                })
              )
            : null
        )
      }


      const statusPillText = report.reverted
        ? '已還原原文並鎖定'
        : report.writeOk
          ? '已精修寫回'
          : report.edited
            ? '未寫回／僅分析'
            : '原文保留'
      const statusPillColor = report.reverted ? 'var(--ap-warn)' : report.writeOk ? 'var(--ap-good)' : 'var(--ap-muted)'
      const statusPillBg = report.reverted ? 'var(--ap-warn-soft)' : report.writeOk ? 'var(--ap-good-soft)' : 'var(--ap-panel)'
      const statusPillBorder = report.reverted ? 'var(--ap-warn-border)' : report.writeOk ? 'var(--ap-good-border)' : 'var(--ap-border)'

      const t2ms = report.tier2 && report.tier2.timing ? Number(report.tier2.timing.tier2Ms) || 0 : 0
      const diffCount = Array.isArray(report.diffs) ? report.diffs.length : 0
      const kpis = [
        { k: '正文字數', v: String(m.chars ?? 0), s: `${m.paragraphs ?? 0} 段` },
        { k: 'Tier 2 耗時', v: t2ms > 0 ? `${(t2ms / 1000).toFixed(1)}s` : '0 Token', s: report.tier2 && report.tier2.ran ? `請求 ${(report.tier2.timing && report.tier2.timing.llmCalls) || 0} 次` : '純本地' },
        { k: '實質改動', v: `${diffCount} 段`, s: report.writeOk ? '已寫回正文' : '原文保留' },
        { k: '對舉句式', v: `${m.antithesisCount ?? 0} 處`, s: `${m.antithesisDensityPer500 ?? 0}/500字` },
      ]

      const renderDecisionCard = () => {
        if (!f || (!f.decisionRoute && !f.decisionJudge && (!f.decisionMode || f.decisionMode === 'off'))) return null
        const decScenes = {
          dialogue: '對白交鋒',
          action: '動作緊張',
          tension: '心理張力',
          intimate: '情感親密',
          atmosphere: '環境氛圍',
          daily: '日常過場',
          conflict: '衝突對峙',
          monologue: '獨白轉場',
        }
        const dr = f.decisionRoute || null
        const dj = f.decisionJudge || null
        const anyOk = Boolean(dr?.ok || dj?.ok || (dj?.fidelityChecked || 0) > (dj?.fidelityErrors || 0))
        const anyErr = Boolean((dr?.attempted && !dr?.ok) || (dj?.attempted && !dj?.ok) || (dj?.fidelityErrors || 0) > 0)
        const statusText = (anyOk && !anyErr)
          ? '已介入'
          : (anyOk && anyErr)
            ? '部分介入（含逾時回退）'
            : (!anyOk && anyErr)
              ? '逾時／異常回退本地'
              : '本輪待命'
        const statusColor = (anyOk && !anyErr)
          ? 'var(--ap-good)'
          : anyErr
            ? 'var(--ap-warn)'
            : 'var(--ap-muted)'
        const statusBg = (anyOk && !anyErr)
          ? 'var(--ap-good-soft)'
          : anyErr
            ? 'var(--ap-warn-soft)'
            : 'var(--ap-panel)'
        const statusBorder = (anyOk && !anyErr)
          ? 'var(--ap-good-border)'
          : anyErr
            ? 'var(--ap-warn-border)'
            : 'var(--ap-border)'
        const activeSrc = (dj?.ok && dj?.source && dj.source !== 'none')
          ? dj.source
          : (dr?.ok && dr?.source && dr.source !== 'none')
            ? dr.source
            : (dj?.source && dj.source !== 'none')
              ? dj.source
              : (dr?.source && dr.source !== 'none')
                ? dr.source
                : f.decisionSourcePref || 'auto'
        const srcLabel = activeSrc === 'host' ? '宿主復用' : activeSrc === 'custom' ? '本插件自訂' : '自動來源'
        const modelLabel = dj?.model || dr?.model || ''
        const totalDecisionMs = (Number(dr?.ms) || 0) + (Number(dj?.ms) || 0) + (Number(dj?.fidelityMs) || 0)
        const metaParts = [srcLabel]
        if (modelLabel) metaParts.push(modelLabel)
        if (totalDecisionMs > 0) metaParts.push(`總耗時 ${totalDecisionMs}ms`)

        const probColor = (p) => {
          const pct = Math.round(Math.max(0, Math.min(1, Number(p) || 0)) * 100)
          return pct >= 72 ? 'var(--ap-bad)' : pct >= 36 ? 'var(--ap-warn)' : 'var(--ap-good)'
        }
        const renderMeter = (label, prob) => {
          const pct = Math.round(Math.max(0, Math.min(1, Number(prob) || 0)) * 100)
          const c = probColor(prob)
          return h(
            'div',
            { className: 'apf-dec-meter' },
            h(
              'div',
              { className: 'apf-dec-meter-row' },
              h('span', { style: { color: 'var(--ap-muted)' } }, label),
              h('span', { style: { fontWeight: 700, color: c } }, `${pct}%`)
            ),
            h(
              'div',
              { className: 'apf-dec-bar' },
              h('div', { className: 'apf-dec-bar-fill', style: { width: `${pct}%`, background: c } })
            )
          )
        }

        const preBody = dr?.ok
          ? [
              h('div', { className: 'apf-dec-stage-v', style: { color: 'var(--ap-good)' } }, `場景：${decScenes[dr.sceneKind] || dr.sceneKind || '未指定'}`),
              h('div', { className: 'apf-dec-stage-s' }, `${dr.focusChar ? `預測焦點角色：${dr.focusChar} · ` : ''}${dr.ms || 0}ms`),
            ]
          : dr?.attempted
            ? [
                h('div', { className: 'apf-dec-stage-v', style: { color: 'var(--ap-warn)' } }, '已回退本地關鍵詞'),
                h('div', { className: 'apf-dec-stage-s' }, dr.error || '逾時或未就緒'),
              ]
            : [
                h('div', { className: 'apf-dec-stage-v', style: { color: 'var(--ap-muted)' } }, '本輪未觸發'),
                h('div', { className: 'apf-dec-stage-s' }, '僅生成前且有範本／角色卡時啟用'),
              ]

        const postActionTxt = dj?.vetoBypass
          ? '否決連勝免審，強制送校'
          : dj?.softSkip
            ? '判定潔淨，軟放行省 Token'
            : dj?.tier2Steered
              ? '已注入 Tier 2 加強警示'
              : '維持正常分流'
        const postBody = dj?.ok
          ? [
              renderMeter('隱性 AI 味', dj.hiddenAiProb),
              renderMeter('對白 OOC', dj.voiceOocProb),
              h('div', { className: 'apf-dec-stage-s', style: { marginTop: '2px' } }, `${postActionTxt} · ${dj.ms || 0}ms`),
            ]
          : dj?.attempted
            ? [
                h('div', { className: 'apf-dec-stage-v', style: { color: 'var(--ap-warn)' } }, '已回退本地規則'),
                h('div', { className: 'apf-dec-stage-s' }, dj.error || '逾時或未就緒'),
              ]
            : [
                h('div', { className: 'apf-dec-stage-v', style: { color: 'var(--ap-muted)' } }, '本輪未觸發'),
                h('div', { className: 'apf-dec-stage-s' }, '僅開啟 Tier 2 且需重寫時執行'),
              ]

        const fidChecked = Number(dj?.fidelityChecked) || 0
        const fidRejected = Number(dj?.fidelityRejected) || 0
        const fidPassed = Number(dj?.fidelityPassed) || 0
        const fidErrors = Number(dj?.fidelityErrors) || 0
        const fidBody = fidChecked > 0
          ? [
              h('div', { className: 'apf-dec-stage-v', style: { color: fidRejected > 0 ? 'var(--ap-warn)' : 'var(--ap-good)' } }, `抽檢 ${fidChecked} 段 · 攔截偏移 ${fidRejected} 段`),
              h('div', { className: 'apf-dec-stage-s' }, `通過 ${fidPassed} 段${fidErrors ? ` · 異常 ${fidErrors} 次` : ''}${dj?.fidelityMs ? ` · ${dj.fidelityMs}ms` : ''}`),
            ]
          : (dj?.fidelityEnabled !== false && f.decisionMode !== 'pre_only')
            ? [
                h('div', { className: 'apf-dec-stage-v', style: { color: 'var(--ap-muted)' } }, '待命（免抽檢）'),
                h('div', { className: 'apf-dec-stage-s' }, '本輪無大幅重寫段落需保真覆核'),
              ]
            : [
                h('div', { className: 'apf-dec-stage-v', style: { color: 'var(--ap-muted)' } }, '未啟用'),
                h('div', { className: 'apf-dec-stage-s' }, '僅在自動／僅後台模式生效'),
              ]

        return h(
          'div',
          {
            className: 'apf-dec-card',
            style: { borderLeftColor: anyErr ? 'var(--ap-warn)' : (anyOk ? 'var(--ap-good)' : 'var(--ap-accent)') },
          },
          h(
            'div',
            { className: 'apf-dec-head' },
            h(
              'div',
              { style: { minWidth: 0 } },
              h('div', { className: 'apf-dec-title' }, apIcon('spark', 13), h('span', null, '決策模型介入診斷')),
              h('div', { className: 'apf-dec-meta' }, metaParts.join(' · '))
            ),
            h(
              'span',
              {
                className: 'apf-pill',
                style: { background: statusBg, color: statusColor, borderColor: statusBorder, whiteSpace: 'nowrap' },
              },
              statusText
            )
          ),
          h(
            'div',
            { className: 'apf-dec-grid' },
            h('div', { className: 'apf-dec-stage' }, h('div', { className: 'apf-dec-stage-k' }, '① 生成前語意路由'), ...preBody),
            h('div', { className: 'apf-dec-stage' }, h('div', { className: 'apf-dec-stage-k' }, '② 後台隱性 AI 味門控'), ...postBody),
            h('div', { className: 'apf-dec-stage' }, h('div', { className: 'apf-dec-stage-k' }, '③ 大改段語意保真裁判'), ...fidBody)
          )
        )
      }

      return h(
        'div',
        shellProps('apf-modal-flex', { width: 'min(680px, calc(100vw - 24px))', maxWidth: '100%', margin: '16px auto', padding: '16px', maxHeight: 'min(88vh, calc(100dvh - 24px))' }),
        renderAtmos(),
        h(
          'div',
          { className: 'apf-modal-inner', style: MODAL_INNER_STYLE },
          h(
            'div',
            { className: 'apf-head' },
          h(
            'div',
            { className: 'apf-head-brand' },
            renderBrandLogo(40),
            h(
              'div',
              { style: { minWidth: 0 } },
              h('h3', { className: 'apf-title' }, `澄文 · AutoProof${report?.pluginVersion ? ` v${report.pluginVersion}` : ''} 校對報告`),
              h('div', { className: 'apf-sub' }, `第 ${turn} 輪 · 支援右上角亮暗與繁簡切換`)
            )
          ),
          h(
            'div',
            { className: 'apf-head-actions' },
            h(
              'span',
              {
                className: 'apf-pill',
                style: { background: statusPillBg, color: statusPillColor, borderColor: statusPillBorder, whiteSpace: 'nowrap' },
              },
              statusPillText
            ),
            h(ThemeSwitch, null),
            h(LocaleSwitch, null),
            h('button', { type: 'button', onClick: close, className: 'apf-btn apf-btn-icon', 'aria-label': '關閉' }, apIcon('close', 14))
          )
        ),
        h(
          'div',
          { className: 'apf-modal-scroll apf-scroll' },
          renderConcentrationCard(),
          h(
            'div',
            { className: 'apf-kpis' },
            ...kpis.map((kp) =>
              h(
                'div',
                { key: kp.k, className: 'apf-kpi' },
                h('div', { className: 'apf-kpi-k' }, kp.k),
                h('div', { className: 'apf-kpi-v' }, kp.v),
                h('div', { className: 'apf-kpi-s' }, kp.s)
              )
            )
          ),
          renderDecisionCard(),
          h('div', { className: 'apf-kv-list' }, ...rows),

        f?.thermostatReceipt && ((f.thermostatReceipt.injectedItems || []).length > 0 || (f.thermostatReceipt.droppedParts || []).length > 0)
          ? h(
              'details',
              {
                style: {
                  marginTop: '10px',
                  borderRadius: 'var(--ap-radius-md)',
                  background: 'var(--ap-panel-soft)',
                  border: '1px solid var(--ap-border)',
                  overflow: 'hidden',
                  fontSize: '12px',
                },
              },
              h(
                'summary',
                {
                  style: {
                    cursor: 'pointer',
                    padding: '8px 12px',
                    color: 'var(--ap-muted)',
                    fontWeight: 600,
                  },
                },
                h('span', { style: { display: 'inline-flex', alignItems: 'center', gap: '6px' } }, apIcon('compass', 13), h('span', null, `恆溫器歸因回執（生成前注入 ${f.thermostatReceipt.chars || 0}/${f.thermostatReceipt.budget || 3400} 字：穩態 ${f.thermostatReceipt.stablePrefixChars || 0} / 動態 ${f.thermostatReceipt.dynamicDeltaChars || 0}）`))
              ),
              h(
                'div',
                { style: { padding: '8px 12px', display: 'flex', flexDirection: 'column', gap: '5px', lineHeight: 1.5 } },
                ...(f.thermostatReceipt.injectedItems || []).map((it, idx) =>
                  h(
                    'div',
                    { key: `tr-item-${idx}`, className: 'apf-tr-row' },
                    h('span', { style: { color: 'var(--ap-text)' } }, `[${it.layer || 'dynamic'}] ${it.tag}`),
                    h('span', { style: { color: 'var(--ap-muted)', textAlign: 'right' } }, it.detail || '')
                  )
                ),
                (f.thermostatReceipt.droppedParts || []).length > 0
                  ? h('div', { style: { color: 'var(--ap-warn)' } }, `超預算裁切：${f.thermostatReceipt.droppedParts.join('、')}`)
                  : null,
                (f.thermostatReceipt.resolvedHabits || []).length > 0
                  ? h('div', { style: { color: 'var(--ap-good)' } }, `上輪已收斂撤除：${f.thermostatReceipt.resolvedHabits.join('、')}`)
                  : null,
                (f.thermostatReceipt.escalatedHabits || []).length > 0
                  ? h('div', { style: { color: 'var(--ap-warn)' } }, `連犯升級提示：${f.thermostatReceipt.escalatedHabits.join('、')}`)
                  : null
              )
            )
          : null,
        Array.isArray(f?.evidenceFindings) && f.evidenceFindings.length > 0
          ? h(
              'details',
              {
                open: true,
                style: {
                  marginTop: '12px',
                  borderRadius: 'var(--ap-radius-md)',
                  background: 'var(--ap-warn-soft)',
                  border: '1px solid var(--ap-warn-border)',
                  overflow: 'hidden',
                  fontSize: '12px',
                },
              },
              h(
                'summary',
                {
                  style: {
                    cursor: 'pointer',
                    padding: '8px 12px',
                    color: 'var(--ap-warn)',
                    fontWeight: 600,
                  },
                },
                `證據鏈對照（共 ${f.evidenceFindings.length} 項：原文引句 vs 卡片規則）`
              ),
              h(
                'div',
                { style: { padding: '8px 12px', display: 'flex', flexDirection: 'column', gap: '6px' } },
                ...f.evidenceFindings.map((ev, eIdx) =>
                  h(
                    'div',
                    {
                      key: `ev-${eIdx}`,
                      style: {
                        padding: '6px 8px',
                        borderRadius: 'var(--ap-radius-sm)',
                        background: 'var(--ap-panel-soft)',
                        border: '1px solid var(--ap-border)',
                        lineHeight: 1.5,
                      },
                    },
                    h('div', { style: { color: 'var(--ap-bad)' } }, `引句：${ev.quote || '—'}`),
                    h('div', { style: { color: 'var(--ap-good)' } }, `基準：${ev.expected || '—'}`)
                  )
                )
              )
            )
          : null,
        f?.gainStats
          ? h(
              'details',
              {
                style: {
                  marginTop: '10px',
                  borderRadius: 'var(--ap-radius-md)',
                  background: 'var(--ap-panel-soft)',
                  border: '1px solid var(--ap-border)',
                  overflow: 'hidden',
                  fontSize: '12px',
                },
              },
              h(
                'summary',
                {
                  style: {
                    cursor: 'pointer',
                    padding: '8px 12px',
                    color: 'var(--ap-muted)',
                    fontWeight: 600,
                  },
                },
                `省流與防護戰績（累計估算省 ~${Number(f.gainStats.estTokensSaved) || 0} Token）`
              ),
              h(
                'div',
                { style: { padding: '8px 12px', lineHeight: 1.7, color: 'var(--ap-muted)' } },
                h('div', null, `低訊號跳過 ${f.gainStats.skippedLowSignal || 0} · 連勝免審 ${f.gainStats.skippedCleanStreak || 0} · 軟放行 ${f.gainStats.skippedDecisionSoft || 0} · 路由短路 ${f.gainStats.shortCircuitedPreRoute || 0}`),
                h('div', null, `單調退回 ${f.gainStats.monotonicRejected || 0} · 外觀鎖攔截 ${f.gainStats.traitDriftBlocked || 0} · 重災解耦 ${f.gainStats.decoupledPasses || 0} · 單段還原 ${f.gainStats.segmentReverts || 0}`),
                Object.keys(f.gainStats.habitCounts || {}).length > 0
                  ? h(
                      'div',
                      null,
                      '高頻病灶 Top 3：' + Object.entries(f.gainStats.habitCounts).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k, c]) => `${k}(${c})`).join('、')
                    )
                  : null
              )
            )
          : null,
        Array.isArray(report.diffs) && report.diffs.length > 0
          ? h(
              'details',
              {
                style: {
                  marginTop: '12px',
                  borderRadius: 'var(--ap-radius-md)',
                  background: 'var(--ap-panel-soft)',
                  border: '1px solid var(--ap-accent-border)',
                  overflow: 'hidden',
                  fontSize: '12px',
                },
              },
              h(
                'summary',
                {
                  style: {
                    cursor: 'pointer',
                    padding: '9px 12px',
                    background: 'var(--ap-accent-soft)',
                    color: 'var(--ap-accent)',
                    fontWeight: 600,
                  },
                },
                h('span', { style: { display: 'inline-flex', alignItems: 'center', gap: '6px' } }, apIcon('edit', 13), h('span', null, `本輪實質改動明細（共 ${report.diffs.length} 段，點擊展開改前／改後對比）`))
              ),
              h(
                'div',
                { className: 'apf-diff-list apf-scroll' },
                ...report.diffs.map((d, dIdx) =>
                  h(
                    'div',
                    { key: `diff-${dIdx}-${d.index}`, className: 'apf-diff' },
                    h(
                      'div',
                      { className: 'apf-diff-meta', style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap' } },
                      h('div', { style: { display: 'inline-flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' } },
                        h('span', null, `第 ${Number(d.index) + 1} 行`),
                        Array.isArray(d.reasons) && d.reasons.length ? h('b', null, d.reasons.join(' / ')) : null
                      ),
                      (report.canUndo && !report.reverted)
                        ? h(
                            'button',
                            {
                              type: 'button',
                              disabled: undoBusy,
                              className: 'apf-btn',
                              style: {
                                padding: '2px 8px',
                                fontSize: '11px',
                                border: '1px solid var(--ap-warn-border)',
                                background: 'var(--ap-warn-soft)',
                                color: 'var(--ap-warn)',
                              },
                              onClick: async () => {
                                if (undoBusy) return
                                setUndoBusy(true)
                                setUndoError('')
                                try {
                                  const res = await ui.callHost('dsh-tavern-autoproof/revert-segment', { gameId, turn, diffIndex: dIdx })
                                  if (res && res.ok && res.report) {
                                    setReport({ ...res.report })
                                  } else {
                                    setUndoError((res && res.error) || '單段還原失敗')
                                  }
                                } catch (e) {
                                  setUndoError(String((e && e.message) || e).slice(0, 140))
                                } finally {
                                  setUndoBusy(false)
                                }
                              },
                            },
                            '↩ 僅還原此段'
                          )
                        : null
                    ),
                    h(
                      'div',
                      { className: 'apf-diff-cols' },
                      h(
                        'div',
                        { className: 'apf-diff-before' },
                        h('span', { className: 'apf-diff-tag' }, '改前'),
                        d.before ? rawText(d.before) : h('span', null, '（空）')
                      ),
                      h(
                        'div',
                        { className: 'apf-diff-after' },
                        h('span', { className: 'apf-diff-tag' }, '改後'),
                        d.after ? rawText(d.after) : h('span', null, '（已整行清理）')
                      )
                    )
                  )
                )
              )
            )
          : null,
        undoError
          ? h(
              'p',
              {
                style: {
                  marginTop: '10px',
                  padding: '9px 10px',
                  borderRadius: 'var(--ap-radius-sm)',
                  background: 'var(--ap-bad-soft)',
                  border: '1px solid var(--ap-bad-border)',
                  color: 'var(--ap-bad)',
                  fontSize: '12px',
                  lineHeight: 1.5,
                },
              },
              '還原失敗：' + undoError
            )
          : null,
        report.writeError
          ? h(
              'p',
              {
                style: {
                  marginTop: '10px',
                  padding: '9px 10px',
                  borderRadius: 'var(--ap-radius-sm)',
                  background: 'var(--ap-bad-soft)',
                  border: '1px solid var(--ap-bad-border)',
                  color: 'var(--ap-bad)',
                  fontSize: '12px',
                  lineHeight: 1.5,
                },
              },
              '寫回失敗：' + report.writeError
            )
          : null,
        report.note
          ? h(
              'p',
              {
                style: {
                  marginTop: '10px',
                  padding: '9px 10px',
                  borderRadius: 'var(--ap-radius-sm)',
                  background: 'var(--ap-warn-soft)',
                  border: '1px solid var(--ap-warn-border)',
                  color: 'var(--ap-warn)',
                  fontSize: '12px',
                  lineHeight: 1.5,
                },
              },
              '提示：' + report.note
            )
          : null,
        h(
          'p',
          {
            style: {
              marginTop: '12px',
              padding: '10px',
              borderRadius: 'var(--ap-radius-sm)',
              background: 'var(--ap-panel-soft)',
              border: '1px solid var(--ap-border)',
              color: 'var(--ap-muted)',
              fontSize: '12px',
              lineHeight: 1.6,
            },
          },
          violationText
        ),
        ),
        h(
          'div',
          { className: 'apf-foot' },
          h(
            'button',
            {
              type: 'button',
              onClick: () => {
                close()
                openSettingsModal(ui, gameId)
              },
              className: 'apf-btn',
              style: {
                borderColor: 'var(--ap-accent-border)',
                background: 'var(--ap-accent-soft)',
                color: 'var(--ap-accent)',
              },
            },
            apIcon('sliders', 13),
            h('span', null, '功能設定')
          ),
          h(
            'div',
            { className: 'apf-foot-group' },
            (report.canUndo && !report.reverted)
              ? h(
                  'button',
                  {
                    type: 'button',
                    disabled: undoBusy,
                    className: 'apf-btn',
                    onClick: async () => {
                      if (undoBusy) return
                      setUndoBusy(true)
                      setUndoError('')
                      try {
                        const res = await ui.callHost('dsh-tavern-autoproof/undo', { gameId, turn })
                        if (res && res.ok && res.report) {
                          setReport({ ...res.report })
                        } else if (res && res.ok) {
                          setReport(prev => ({ ...prev, reverted: true, canUndo: false, note: '已手動一鍵還原原文（已鎖定，非手動「重新校對」不再自動改寫）' }))
                        } else {
                          setUndoError((res && res.error) || '還原失敗')
                        }
                      } catch (e) {
                        setUndoError(String((e && e.message) || e).slice(0, 140))
                      } finally {
                        setUndoBusy(false)
                      }
                    },
                    style: {
                      border: '1px solid var(--ap-warn-border)',
                      background: 'var(--ap-warn-soft)',
                      color: 'var(--ap-warn)',
                    },
                  },
                  apIcon('undo', 13),
                  h('span', null, undoBusy ? '還原中…' : (report.sessionOnlyUndo ? '還原原文（僅本次會話）' : '一鍵還原原文'))
                )
              : null,
            h(
              'button',
              {
                type: 'button',
                className: 'apf-btn apf-btn-primary',
                onClick: async () => {
                  try {
                    close()
                    ui.openOverlay({
                      gameId,
                      dismissible: true,
                      render: ({ close: close2 }) => h(ProofRunner, { ui, gameId, turn, close: close2 }),
                    })
                  } catch (e) {
                    ui.callHost('dsh-tavern-autoproof/clientlog', { rerunError: String((e && e.message) || e).slice(0, 120) }).catch(() => {})
                  }
                },
                style: {
                  border: '1px solid var(--ap-accent)',
                  background: 'var(--ap-accent)',
                  color: 'var(--ap-accent-ink)',
                },
              },
              '重新校對本輪'
            ),
            h(
              'button',
              {
                type: 'button',
                onClick: close,
                className: 'apf-btn',
                style: {
                  border: '1px solid var(--ap-border)',
                  background: 'transparent',
                  color: 'var(--ap-ink)',
                },
              },
              '關閉'
            )
          )
        )
        )
      )
    }

    return {
      name: 'dsh-tavern-autoproof',
      inject: ['tavernUi'],
      apply(ctx) {
        try {
          if (!ctx || !ctx.tavernUi) return
          ensureAutoProofStyles()
          if (typeof ctx.effect === 'function') {
            ctx.effect(() => () => {
              try {
                if (typeof document !== 'undefined') {
                  document.getElementById('dsh-autoproof-ui-style')?.remove?.()
                  document.getElementById('dsh-autoproof-ripple-stage')?.remove?.()
                }
              } catch {}
            })
          }
          const ui = ctx.tavernUi

          try {
            ui.callHost('dsh-tavern-autoproof/clientlog', {
              boot: true,
              apiVersion: ui.apiVersion,
              hasWatchTurnState: typeof ui.watchTurnState,
              hasGetTurnState: typeof ui.getTurnState,
            }).catch(() => {})
          } catch {}

          ui.registerMessageAction({
            id: 'proof',
            label: tl('校對結果'),
            when: ({ settled }) => settled,
            run: async ({ gameId, turn }) => {
              if (typeof ui.openOverlay === 'function') {
                ui.openOverlay({
                  gameId,
                  dismissible: true,
                  render: ({ close }) => h(ProofRunner, { ui, gameId, turn, close, mode: 'report' }),
                })
                return
              }
              await ui.callHost('dsh-tavern-autoproof/report', { gameId, turn }).catch(() => null)
            },
          })

          ui.registerComposerAction({
            id: 'rerun-proof',
            label: tl('重新校對'),
            when: ({ busy, turn }) => !busy && Number.isInteger(turn) && turn > 0,
            run: async ({ gameId, turn }) => {
              if (typeof ui.openOverlay === 'function') {
                ui.openOverlay({
                  gameId,
                  dismissible: true,
                  render: ({ close }) => h(ProofRunner, { ui, gameId, turn, close }),
                })
                return
              }
              await ui.callHost('dsh-tavern-autoproof/proof', { gameId, turn }).catch(() => null)
            },
          })

          ui.registerComposerAction({
            id: 'proof-settings',
            label: tl('校對設定'),
            when: () => true,
            run: async ({ gameId }) => {
              openSettingsModal(ui, gameId)
            },
          })
        } catch {
          // 瀏覽器側拋錯會拖垮整個頁面，吞掉並放棄功能
        }
      },
      __test: {
        decodeNovelBuffer,
        parseZipEntries,
        htmlToNovelText,
        decodeEpubBuffer,
        sampleNovelInBrowser,
        toSimplified,
        getLocale,
        setLocale,
        getTheme,
        getThemePref,
        setTheme,
        STYLE_VER,
        rawText,
        SettingsOverlay,
        ProofRunner,
        ReportOverlay,
      },
    }
  },
})
