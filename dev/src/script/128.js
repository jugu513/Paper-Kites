/* ================= BF.dsl —— 权限内核 =================

   纸鸢收敛后的 DSL 内核：只保留四档权限（read / data / full / secrets）、
   授权有效期（7 天，会话级）、密钥统一闸门（_secretGate）。
   原「DSL 终端 v3」的 REPL、脚本编辑器、任意 JS 执行与终端 UI（原 129 段）
   已全部移除，CSP 因此不再需要 unsafe-eval。

   Agent 的能力面不经本模块：BF.agent 直接投影 BF.hub.describe()，
   经 BF.hub.invoke 调度（见 178 段 BF.agent）。权限档位仍由本模块
   单一真源维护，hub 的能力判定（_capAllowed）与密钥闸门都从这里取档。

   高级用户想要可编程终端，可用原北风：https://github.com/jugu513/beifeng-reader

   导出名 permLevel / isSecretLSKey 等保持不变 —— 178 段与 hub 按同名消费。 */
BF.dsl = (function () {
  const LS_PERM = 'dsl_perm';            /* 权限档位：见 PERM_LEVELS（会话级） */
  const LS_GRANT = 'dsl_perm_granted';   /* 授权时间戳，用于 7 天有效期判定 */
  /* 权限档位单一真源：hub 能力判定、提权弹窗与徽章都取这里，
     避免加档位时只改判定不改展示——展示漂移比功能错更难发现。 */
  const PERM_LEVELS = ['read', 'data', 'full', 'secrets'];
  /* ---- 权限系统 ----
     权限档位用会话级存储（sessionStorage）：手册、提权弹窗、徽章等
     「仅本次会话生效，关闭面板后复位为只读」的承诺，实现必须与文案一致。
     sessionStorage 不可用时退化为进程内替身（生命周期更短，更严格）。
     授权时间戳 LS_GRANT 参与有效期判断：超期自动降回只读。 */
  const DATA_WHITELIST = new Set(['books_meta', 'bookmarks', 'highlights', 'notes', 'vocab', 'read_goal', 'daily', 'last_book', 'settings']);
  const PERM_TTL = 7 * 24 * 3600 * 1000;   /* 授权有效期：超期自动降回只读 */
  function _sGet(k, d) {
    if (BF.store.ssGet) return BF.store.ssGet(k, (BF.store.memGet ? BF.store.memGet(k, d) : d));
    return BF.store.memGet ? BF.store.memGet(k, d) : d;
  }
  function _sSet(k, v) {
    if (BF.store.ssSet) BF.store.ssSet(k, v);
    if (BF.store.memSet) BF.store.memSet(k, v);
  }
  function _permLevel() {
    try {
      var lv = _sGet(LS_PERM, 'read') || 'read';
      if (lv !== 'read') {
        var g = _sGet(LS_GRANT, 0) || 0;
        /* 无时间戳视为不可信 → 降级。
           若写成「有时间戳才检查」，「档位非只读但没有授权时间戳」就会被
           无限期保留 —— 这条路径只在授权写入失败时出现（sessionStorage 满、
           或存储被外部改动），属于异常态，不该当成有效授权长期挂着。
           fail-closed：拿不到证据就当没有授权。 */
        if (!g || Date.now() - g > PERM_TTL) { _sSet(LS_PERM, 'read'); return 'read'; }
      }
      return lv;
    } catch (e) { return 'read'; }
  }
  /* 兼容旧数据：localStorage 的 pk_dsl_perm 是跨会话持久档位的旧存档。
     首次进入时读取并清掉 —— 否则用户会带着上次会话的权限进来，
     与「仅本次会话」的承诺不符。 */
  function _migrateLegacyPerm() {
    try {
      if (!BF.store.lsGet) return;
      var legacy = BF.store.lsGet(LS_PERM, null);
      if (legacy) {
        BF.store.lsRemove(LS_PERM);
        BF.log && BF.log.info('已将 DSL 权限档位从「跨会话持久」迁移为「本次会话有效」：' + legacy);
      }
      /* 遗留授权时间戳同样在 localStorage：档位清掉而时间戳留着，
         会成为一份无主的陈旧元数据（也可能在日后的迁移逻辑里被误读为有效授权）。
         两者成对出现，一并清除。 */
      var legacyGrant = BF.store.lsGet(LS_GRANT, null);
      if (legacyGrant) {
        BF.store.lsRemove(LS_GRANT);
        BF.log && BF.log.info('已清理旧版 DSL 授权时间戳（陈旧授权元数据）');
      }
    } catch (e) { BF.err.report('dsl.legacyGrantCleanup', e); }
  }
  function _grantPerm(level) {
    if (level === 'read') { _sSet(LS_PERM, 'read'); return 'read'; }
    if (level === 'data' || level === 'full' || level === 'secrets') {
      /* 提升权限需用户确认 */
      const ok = BF.ask && BF.ask.confirm ? BF.ask.confirm({
        title: 'DSL 权限提升',
        body: '脚本请求 <b>' + (level === 'data' ? '应用数据写' : level === 'secrets' ? '读取密钥' : '全局写入') + '</b> 权限。<br/>' +
          (level === 'data' ? '可写：书架元数据 / 便签 / 书签 / 划线 / 生词本 / 普通设置项。'
            : level === 'secrets' ? '可读取 AI 密钥明文，并同时包含 full 档的全部写入与不可逆操作权限。请确认你信任当前运行的脚本。'
              : '可写：任意本地存储键 + 全部设置项 + 写入 AI 密钥。') +
          '<br/><span class="u-warning-ink" >仅本次会话生效，关闭页面后复位为只读。</span>',
        confirmText: '授权',
        danger: level === 'data' ? 1 : level === 'secrets' ? 3 : 2,
        force: level === 'data', op: 'dsl.elevate.' + level, facts: {},
      }) : Promise.resolve(false);
      return ok.then(function (yes) { if (yes) { _sSet(LS_PERM, level); _sSet(LS_GRANT, Date.now()); return level; } return _permLevel(); });
    }
    return _permLevel();
  }
  /* 权限校验（纯判定、不写）—— _permWrite 与
     settings 写入路径（TOOLS.settings.set /
     REPL settings 命令）共用。 */
  function _permCan(k) {
    const lv = _permLevel();
    const isData = DATA_WHITELIST.has(k);
    if (lv === 'read') return { ok: false, error: '当前只读权限（perm data 可申请应用数据写）' };
    if (lv === 'data' && !isData) return { ok: false, error: 'data 级仅可写应用白名单键（' + k + ' 不在白名单）' };
    return { ok: true };
  }
  function _permWrite(k, v) {
    /* 整包写入 settings 会绕过 BF.settings.set 的密钥闸门与 SETTING_DENY，
       使 data 档脚本可整包覆写含明文 aiApiKey 的设置 —— 一律禁止，引导走逐项 cfg.set。 */
    if (k === 'settings') return { ok: false, error: '整包写入 settings 已禁用（密钥可被绕过）；请用 cfg.set 逐项设置' };
    const g = _permCan(k);
    if (!g.ok) return g;
    try { BF.store.lsSet(k, v); return { ok: true }; }
    catch (e) { return { ok: false, error: e.message }; }
  }
  /* ---- 密钥操作统一鉴权 ----
     一切触达密钥明文/载体的路径（hub 的 cfg.set / cfg.secret 与
     未来受控脚本通道）都必须经统一闸门，不得有旁路。闸门与现有
     权限档位叠加：
     - read 档：默认读不到任何密钥明文（直接拒绝，不弹窗）；
     - data 档：首次授权（会话级标记，本会话内不再重复问）；
     - full 档：每次确认（不记忆，逐次弹窗）；
     确认走 BF.ask danger=3 requireY（须回复 y）。
     密钥集合以 BF.store.PRIV_KEYS 为唯一来源；「settings」
     整键是密钥载体（其值含全部密钥明文），read 档枚举
     （lsKeys）同样隐藏密钥载体键名。 */
  const LS_SECRET_OK = 'dsl_secret_ok';   /* data 档首次授权标记（会话级） */
  const SECRET_SETTING_KEYS = new Set(BF.store.PRIV_KEYS);
  /* 显示策略不在 PRIV_KEYS（它本身不是密钥），但脚本能改它就等于能给自己开密钥显示权限 ——
     按密钥级设置对待：读写都过 _secretGate。 */
  SECRET_SETTING_KEYS.add('keyReveal');
  const SECRET_LS_KEYS = new Set(BF.store.PRIV_KEYS);
  SECRET_LS_KEYS.add(BF.store.K.SETTINGS);
  /* 终端留痕也是密钥载体（闸门放行后的明文回显会落进这一份缓冲），
     与 SETTINGS 同档处理：read 档不枚举、ls 读它同样要过闸门。 */
  SECRET_LS_KEYS.add(BF.store.K.DSL_LOG);
  function _isSecretSettingKey(k) { return SECRET_SETTING_KEYS.has(k); }
  function _isSecretLSKey(k) { return SECRET_LS_KEYS.has(k); }
  function _secretGranted() { try { return _sGet(LS_SECRET_OK, false); } catch (e) { return false; } }
  async function _secretGate(label) {
    var lv = _permLevel();
    if (lv === 'read') return false;
    if (lv === 'data' && _secretGranted()) return true;
    var ok = false;
    try {
      ok = await BF.ask.confirm({
        title: '密钥访问确认',
        body: '脚本请求' + (label || '读写') + '密钥明文（AI 服务凭证 / PIN 哈希等敏感设置）。',
        danger: 3,
        requireY: true,
        op: 'secret-access',
        facts: { 操作: label || '密钥读写' }
      });
    } catch (e) { ok = false; }
    if (ok && lv === 'data') { try { _sSet(LS_SECRET_OK, true); } catch (e) {} }
    return ok;
  }
  /* 未授权同步快照口只回剥掉密钥的浅拷贝（read 档默认态） */
  function _stripSecretSettings(src) {
    const out = {};
    for (const k in (src || {})) {
      if (_isSecretSettingKey(k)) continue;
      out[k] = src[k];
    }
    return BF.store.stripPresetSecrets(out);
  }
  /* 启动即迁移：旧版把权限档位持久化在 localStorage，进入时清掉降回只读 */
  try { _migrateLegacyPerm(); } catch (e) {}

  return {
    PERM_LEVELS: PERM_LEVELS.slice(),
    permLevel: _permLevel,
    grantPerm: _grantPerm,
    permCan: _permCan,
    permWrite: _permWrite,
    secretGate: _secretGate,
    isSecretSettingKey: _isSecretSettingKey,
    isSecretLSKey: _isSecretLSKey,
    stripSecretSettings: _stripSecretSettings,
  };
})();

/* ============================================================
   BF.hub —— 能力中枢（能力的唯一实现）

   硬约束：本模块只做「注册 + 调度 + 权限校验」，业务逻辑一律留在各能力的
   run 里。一旦业务沉进来，hub 会变成新的「什么都往里塞」的黑洞 ——
   （已移除的）DSL 工具集曾把 30+ 工具全塞在一个对象里，正是要避免的前车之鉴。

   为什么需要它：命令注册表、权限判定曾平行发展且互相不知情 —— 同一种能力
   有多个入口、多套权限逻辑（commands.run 曾零鉴权）。收编到一处后，
   所有调用路径共用同一个检查点。

   能力契约：
     id     唯一标识，点分层级（'shelf.tag' / 'read.next'）
     label  人类可读名，供界面展示
     cap    能力声明，权限唯一来源。缺失一律拒绝（见 invoke）
     args   参数签名，供 UI 参数收集与脚本参考
     ret    返回类型，供类型标注
     scope  'single' | 'batch'，batch 类自动进入命令注册表
     run    业务实现
   ============================================================ */
BF.hub = (function () {
  var _caps = new Map();

  /* 能力目录：cap → 说明。集中在此，避免各处硬编码字符串。
     前缀通配的必要性：命令列表在运行时不可静态枚举 ——
     BF.modules 的 _wire() 会自动注册插件声明的 commands[]，收编规则
     也会批量登记历史命令。逐条标注在原理上无法完备。 */
  var CAPS = {
    'store:read':       '读取书架、笔记、书签、划线、生词',
    'store:write':      '写入书架元数据、笔记、书签、划线、生词',
    'settings:write':   '修改普通设置项',
    'settings:raw':     '整体覆盖设置（绕过单键粒度）',
    'secrets:write':    '写入 AI 密钥',
    'secrets:read':     '读取 AI 密钥明文',
    'cmd:navigate':     '界面导航类命令',
    'cmd:read':         '阅读控制类命令',
    'cmd:write':        '写入类命令',
    'cmd:danger':       '破坏性命令（删除、重置、覆盖）',
    'net':              '发起网络请求'
  };

  /* 能力判定：支持精确匹配与前缀通配（'cmd:read.*' 命中已注册的 cmd:read）。
     未在目录中登记的能力一律视为「未声明」—— 宁可误拒也不误放。 */
  function _resolveCap(cap) {
    if (!cap) return null;
    if (Object.prototype.hasOwnProperty.call(CAPS, cap)) return cap;
    var i = cap.indexOf('.*');
    if (i > 0) {
      var base = cap.slice(0, i);
      if (Object.prototype.hasOwnProperty.call(CAPS, base)) return base;
    }
    return null;
  }
  /* 声明该能力的脚本是否已获得授权。授权由 DSL 的三级权限体系判定，
     中枢不重复实现提权流程，只消费结论。
     分档要点：破坏性能力（cmd:danger）要求 full，data 档不够 ——
     data 的语义是「改数据」，而 delete/reset 的后果是不可逆，不是可改回来。 */
  function _capAllowed(cap) {
    if (!cap) return false;
    var base = _resolveCap(cap);
    if (!base) return false;
    try {
      if (!BF.dsl || !BF.dsl.permLevel) return true;   /* 非脚本上下文（界面 / 内部调用）不设限 */
      var lv = BF.dsl.permLevel();
      if (lv === 'secrets') return true;               /* secrets 为最高档，覆盖全部 */
      if (base === 'secrets:read') return false;       /* 独立于 full：未显式授权永不放行 */
      if (base === 'secrets:write') return lv === 'full';
      if (base === 'cmd:danger') return lv === 'full';
      if (base === 'store:write' || base === 'settings:write' || base === 'settings:raw' || base === 'cmd:write') {
        return lv === 'data' || lv === 'full';
      }
      return true;   /* 读取类与导航类：只读档即可 */
    } catch (e) { return false; }
  }

  function register(cap) {
    if (!cap || !cap.id) return null;
    /* 与 BF.commands.register 同口径拒绝覆盖（撞名由 register 直接拒）：
       重复登记若静默换掉 _caps 里的 run，注册表与命令视图就成了两处
       事实、彼此漂移。确需更新先 unregister 再注册。 */
    if (_caps.has(cap.id)) {
      BF.log && BF.log.warn('能力「' + cap.id + '」已登记，拒绝覆盖（保留先登记者；确需更新请先 unregister）');
      return null;
    }
    var c = {
      id: cap.id,
      label: cap.label || cap.id,
      keywords: cap.keywords || '',
      cat: cap.cat || '通用',
      cap: cap.cap || null,
      args: Array.isArray(cap.args) ? cap.args : [],
      ret: cap.ret || null,
      scope: cap.scope === 'batch' ? 'batch' : 'single',
      /* 契约字段走白名单拷贝：新字段必须在这里登记，否则注册时写了也会被丢掉
         （代理内核读 selfUndo 来决定「还要不要再包一条撤销」，读不到就会重复登记）。
         confirm 同理：invoke 用 c.confirm === false 判断「能力自带确认」，白名单漏了它，
         已声明 confirm:false 的四个危险能力（重置/清缓存/删备份/导入）就会在
         自身确认之外再叠一层中枢通用确认，连弹两窗——这正是注释里承诺要避免的。 */
      selfUndo: !!cap.selfUndo,
      confirm: cap.confirm === false ? false : undefined,
      run: cap.run
    };
    _caps.set(c.id, c);
    /* 同步进命令注册表 —— 命令系统是中枢的一个视图，
       而不再是独立的能力来源。 */
    try {
      if (typeof BF.commands !== 'undefined' && BF.commands.register) {
        BF.commands.register({
          id: c.id, label: c.label, keywords: c.keywords, cat: c.cat,
          run: function () {
            /* 命令视图是中枢能力的转发壳：失败必须把 error 说出来——
               若把 {ok:false,error} 吞掉只回 true/false，权限不足 /
               能力未声明 cap / 执行异常从命令视图触发时
               既不给成功也不给失败，用户只看到「点了没反应」
               （data.clearCache 在 read 档下正是这条）。
               成功仍归各能力自己报（见 data.clearCache / clearBackups 的 run），
               转发壳不越权替它们报喜；「已取消」是良性的不作为，
               文案交给能力自己，这里不当错误播报。
               invoke 可能同步返回对象、也可能返回 Promise，
               两条都归一化。 */
            var r = BF.hub.invoke(c.id);
            var settle = function (res) {
              if (res && res.ok === false && res.error && res.error !== '已取消') BF.noti.error(res.error);
              return !!(res && res.ok !== false);
            };
            return (r && typeof r.then === 'function') ? r.then(settle) : settle(r);
          }
        });
      }
    } catch (e) { BF.err.report('hub.register.cmd', e); }
    return c;
  }
  /* 取消登记。刻意不动 BF.commands —— 命令表里那条
     的所有权归原注册模块（或收编前的历史命令），中枢只收回自己
     的「能不能调」判定，不越权拆别人的视图。 */
  function unregister(id) {
    return _caps.delete(id);
  }

  /* ---- 命令批量收编 ----
     历史命令只有命令表、没有能力标注，BF.commands.run 因而零鉴权。
     这里按 id 前缀批量推导 cap 并登记到中枢，它们与手写能力走同一条调度路径。

     前缀 → 能力的推导规则（集中在此，便于审阅）：
       nav. / help. / sys. / stats. / noti. / ws. / find. / plugins. / dev.
         → cmd:navigate   纯导航或开关，不改数据
       read.* 导航子集（continue/prev/next/first/last/goto/toc/search/
         closeDrawer/remain）
         → cmd:navigate   纯导航（见 CAP_RULES 内拆档注释）
       read.* 其余（bookmark/export/fontUp/fontDown/lhUp/lhDown/
         microread）/ theme. / scene. / tts. / book.
         → settings:write 改设置或写阅读状态
       import. / data.export* / base.export / base.backup / workshop.author
         → cmd:write      新增数据或导出文件
       data.reset / data.clearCache / data.import / base.reset
         → cmd:danger     不可逆操作（另见显式危险确认）
       ai.
         → store:read     AI 相关命令读数据后交给网关
       其余无法归类者一律不登记 —— 默认拒绝优于猜测放行。 */
  var CAP_RULES = [
    [/^(nav|help|sys|stats|noti|ws|find|plugins|dev|app)\./, 'cmd:navigate'],
    /* read.* 族拆档：整族一律 settings:write 等于「翻章/跳目录/继续阅读」
       也要 data 档——这些是纯导航（开面板、切章、跳进度），不产生新的
       用户数据。导航子集定为 cmd:navigate（read 档即可调）；真正改状态的
       read.*（书签、导出、字号/行距、微读开关）仍留 settings:write。 */
    [/^read\.(?:continue|prev|next|first|last|goto|toc|search|closeDrawer|remain)$/, 'cmd:navigate'],
    [/^(read|theme|scene|tts|book)\./, 'settings:write'],
    /* data.autobackup 写入新的备份快照（会占存储配额），与导出同级；
       不在本条列出就会落到兜底之外被判「未归类」而误拒。 */
    [/^(import|data\.(export|autobackup)|base\.export|base\.backup|workshop\.author)\b/, 'cmd:write'],
    /* 加密导出 / 自包含包导出：同样是导出，落在 data.exportEnc / data.exportSelfPkg
       这两个带后缀的 id 上；上一条 data\.(export|autobackup) 因 \b 匹配不到它们，
       需要本条接住。 */
    [/^data\.export/, 'cmd:write'],
    /* 危险规则刻意独立成条：data.import / data.reset / data.clearCache 三个 id
       互不相干，不会被上一条写规则误捕（写规则只匹配 data.export / data.autobackup）。 */
    [/^(data\.reset|data\.clearCache|data\.import|base\.reset)\b/, 'cmd:danger'],
    [/^ai\./, 'store:read'],
    [/^(diag|base|workshop)\./, 'cmd:navigate']   /* 面板入口：只开面板，危险动作在面板内另有确认 */
  ];
  function capForId(id) {
    for (var i = 0; i < CAP_RULES.length; i++) {
      if (CAP_RULES[i][0].test(id)) return CAP_RULES[i][1];
    }
    return null;
  }
  /* 把已注册的命令收编进中枢。返回 {ok, skipped} 便于观测。
     刻意不改动命令自身的 run —— 命令表仍是「做什么」的真相，
     中枢只接管「能不能调」的判定，两层职责不混。 */
  function adoptCommands(opt) {
    opt = opt || {};
    var res = { ok: 0, skipped: [] };
    try {
      var list = (BF.commands && BF.commands.list) ? BF.commands.list() : [];
      list.forEach(function (c) {
        if (!c || !c.id) return;
        if (_caps.has(c.id)) return;                       /* 已收编，不重复 */
        if (/^dsl:/.test(c.id)) {                          /* 脚本命令：run 体是任意用户 JS */
          _caps.set(c.id, {
            id: c.id, label: c.label || c.id, keywords: c.keywords || '',
            cat: c.cat || '脚本', cap: 'cmd:danger', args: [], ret: null,
            scope: 'single', run: c.run
          });
          res.ok++; return;
        }
        var cap = capForId(c.id);
        if (!cap) { res.skipped.push(c.id); return; }
        _caps.set(c.id, {
          id: c.id, label: c.label || c.id, keywords: c.keywords || '',
          cat: c.cat || '通用', cap: cap, args: [], ret: null,
          scope: 'single', run: c.run
        });
        res.ok++;
      });
    } catch (e) { BF.err.report('hub.adoptCommands', e); }
    return res;
  }

  /* 唯一调度出口。所有调用路径（脚本 / 命令总线）都经此，
     权限判定因此不存在「某个入口忘了查」的漏洞。 */
  function invoke(id, args, opts) {
    var c = _caps.get(id);
    if (!c) return { ok: false, error: '未登记的动作：' + id };
    if (typeof c.run !== 'function') return { ok: false, error: '动作未实现：' + id };
    /* 无 cap 声明的能力默认拒绝：动态注册的命令（dsl:run:*、插件 commands[]）
       无法逐条标注，与其漏标即放行，不如强制走显式声明。 */
    if (!c.cap) {
      return { ok: false, error: '动作「' + id + '」未声明 cap，按默认拒绝处理（请为其补充 cap）' };
    }
    if (!_capAllowed(c.cap)) {
      return { ok: false, error: '能力「' + id + '」需要 ' + c.cap + ' 授权（当前权限：' + _permName() + '）' };
    }
    /* 危险能力在执行前二次确认，且确认失败即中止，不做部分写入。
       cap 声明 confirm:false 表示能力内部自带确认
       （如 BF.ask danger=2，文案区分操作语义）——
       中枢通用确认不再叠加，避免同一操作连弹两窗。 */
    if ((opts && opts.confirm !== false) && c.confirm !== false && c.cap.indexOf('cmd:danger') === 0) {
      var label = c.label || id;
      if (typeof BF.ask !== 'undefined' && BF.ask.confirm) {
        return BF.ask.confirm({
          title: '确认执行：' + label,
          body: '该操作用于不可逆修改，请确认后继续。',
          confirmText: '确认执行', danger: 2, op: id
        }).then(function (ok) {
          if (!ok) return { ok: false, error: '已取消' };
          return _runCap(c, args);
        });
      }
    }
    return _runCap(c, args);
  }
  function _permName() {
    try { return (BF.dsl && BF.dsl.permLevel) ? BF.dsl.permLevel() : 'read'; } catch (e) { return 'read'; }
  }
  function _runCap(c, args) {
    /* 能力自己回 {ok:false,...} 时外层不能报成功：命令视图、代理与 DSL 都读外层 ok，
       一律包成 {ok:true} 就等于在转发那一刻把「中枢说失败了」抹掉。
       只认显式的 ok 字段，别的形状不猜。 */
    function wrap(v) { return (v && v.ok === false) ? v : { ok: true, value: v }; }
    try {
      var r = c.run.apply(c, Array.isArray(args) ? args : (args === undefined ? [] : [args]));
      return (r && typeof r.then === 'function')
        ? r.then(wrap,
               function (e) { BF.err.report('hub.invoke:' + c.id, e); return { ok: false, error: (e && e.message) || String(e) }; })
        : wrap(r);
    } catch (e) {
      BF.err.report('hub.invoke:' + c.id, e);
      return { ok: false, error: (e && e.message) || String(e) };
    }
  }

  function get(id) { return _caps.get(id) || null; }
  function has(id) { return _caps.has(id); }
  function list(opt) {
    var arr = Array.from(_caps.values());
    if (opt && opt.scope) arr = arr.filter(function (c) { return c.scope === opt.scope; });
    return arr;
  }
  /* 供 DSL / AI 查询「我能做什么」：把已注册能力连同其可用状态一并列出 */
  function describe(opt) {
    return list(opt).map(function (c) {
      return { id: c.id, label: c.label, cap: c.cap, args: c.args, ret: c.ret, scope: c.scope, selfUndo: !!c.selfUndo, allowed: _capAllowed(c.cap) };
    });
  }
  return { register, unregister, invoke, get, has, list, describe, CAPS: CAPS, _resolveCap: _resolveCap,
           _capAllowed: _capAllowed, adoptCommands: adoptCommands, capForId: capForId };
})();

/* ============================================================
   中枢能力收编（首批 10 项）

   选取标准：优先覆盖权限破口——read 默认档可改设置、写删便签、
   删书、跑 data.reset；收编后这四条路径不再是绕过 _permWrite 的
   独立入口，而是中枢的一个调用方，破口结构性消失（无需逐处打补丁）。

   剩余命令与 TOOLS 按同规则分批收编：一次全改 96 个端点，
   出错时无法定位影响面。
   ============================================================ */
(function () {
  var H = BF.hub;
  if (!H) return;

  /* ---- 破坏性（cap: cmd:danger，要求 full + 执行前二次确认） ---- */
  H.register({
    id: 'data.reset', label: '重置全部数据', keywords: 'reset 重置 清空 危险', cat: '数据',
    /* 能力内部自带确认（BF.bk.resetAll 的 danger 3）时，
       中枢通用确认不叠加——两条都在就会连弹两窗，
       且第一窗的文案比第二窗弱、还没有任何事实支撑。 */
    cap: 'cmd:danger', confirm: false, args: [], ret: null, scope: 'single',
    run: function () {
      /* 重置的确认与 danger 档位统一由 BF.bk.resetAll 落地 */
      return BF.bk.resetAll();
    }
  });
  H.register({
    id: 'data.clearCache', label: '清空缓存', keywords: 'cache 缓存 清理', cat: '数据',
    /* 确认由能力内部经 BF.ask danger=2 完成
       （文案区分「可重建临时数据」与「自动备份」），
       中枢通用确认（confirm:false）不再叠加。 */
    cap: 'cmd:danger', confirm: false, args: [], ret: 'dict[str,int]', scope: 'single',
    run: function () {
      /* 反馈绑在能力上：中枢的转发视图只报成败，
         成功/取消/失败的吐司文案只能住在能力 run 里，
         否则「清空缓存」做完就是静默的、失败也是静默的。 */
      return BF.store.clearTransients().then(function (r) {
        if (r && r.cancelled) { BF.noti.info('已取消'); return r; }
        BF.noti.success('已清空缓存（' + ((r && r.cleared) || 0) + ' 项临时数据）');
        return r;
      }).catch(function () { BF.noti.warn('清空失败'); });
    }
  });
  H.register({
    id: 'data.clearBackups', label: '删除自动备份', keywords: 'backup 备份 删除 清空 自动备份', cat: '数据',
    /* 自动备份不是临时数据 —— 独立入口、独立确认，
       文案明示「删除后无法找回」（能力内部 BF.ask
       danger=2），中枢通用确认不叠加。 */
    cap: 'cmd:danger', confirm: false, args: [], ret: 'dict[str,int]', scope: 'single',
    run: function () {
      /* 吐司由能力自己播报；中枢转发视图只报成败，不重复文案。 */
      return BF.store.clearBackups().then(function (r) {
        if (r && r.cancelled) { BF.noti.info('已取消'); return r; }
        BF.noti.success('已删除全部自动备份（删除后无法找回）');
        return r;
      }).catch(function () { BF.noti.warn('删除失败'); });
    }
  });
  H.register({
    id: 'data.import', label: '导入备份', keywords: 'import 备份 恢复', cat: '数据',
    /* 确认内聚于 BF.bk.importFile（同名导入 danger 1 / 覆盖当前 danger 2）——
       那里才知道文件解析结果，中枢此时连用户要选哪个文件都不知道。 */
    cap: 'cmd:danger', confirm: false, args: [], ret: null, scope: 'single',
    run: function () {
      var fi = document.createElement('input');
      fi.type = 'file'; fi.accept = '.json,application/json';
      fi.onchange = function () { if (fi.files && fi.files[0]) BF.bk.importFile(fi); };
      fi.click();
      return '已打开文件选择器';
    }
  });

  /* ---- 应用数据写（cap: store:write，要求 data） ---- */
  H.register({
    id: 'shelf.batchDelete', label: '批量删除书籍', keywords: 'delete 删除 批量 书', cat: '书架',
    cap: 'store:write', scope: 'batch',
    args: [{ name: 'ids', type: 'list[str]', required: true }],
    ret: 'dict',
    run: function (ids) {
      ids = (ids || []).filter(Boolean);
      if (!ids.length) return { ok: false, error: '未指定书籍 ID' };
      /* 批删必须走带确认的唯一入口 BF.app.deleteBooks，
         不得零确认直调删除定时器 */
      if (BF.app && BF.app.deleteBooks) return BF.app.deleteBooks(ids).then(function (done) { return { ok: !!done, deleted: done ? ids.length : 0 }; });
      return { ok: false, error: '批量删除入口不可用' };
    }
  });
  /* ---- 回收站：列出 / 恢复 / 彻底删除 / 清空 ----
     彻底删除与清空各自内聚确认（danger 3，问前先验取数据层真值），
     中枢不重复问，所以两条都带 confirm: false；档位仍要 full ——
     权限轴与确认轴是两件事，谁也不替代谁。 */
  H.register({
    id: 'trash.list', label: '列出回收站', keywords: 'trash 回收站 删除 恢复', cat: '数据',
    cap: 'store:read', args: [], ret: 'list[dict]',
    run: function () {
      return BF.trash.list().map(function (x) { return { id: String(x.meta.id), title: x.meta.title, deletedAt: x.deletedAt }; });
    }
  });
  H.register({
    id: 'trash.restore', label: '从回收站恢复书籍', keywords: 'trash restore 回收站 恢复 书', cat: '数据',
    cap: 'store:write', args: [{ name: 'id', type: 'str', required: true }], ret: 'dict', scope: 'single',
    run: function (id) { return BF.trash.restore(id).then(function (ok) { return { ok: !!ok, restored: !!ok }; }); }
  });
  H.register({
    id: 'trash.purge', label: '彻底删除回收站里的书', keywords: 'trash purge 回收站 彻底删除 不可恢复', cat: '数据',
    cap: 'cmd:danger', confirm: false, args: [{ name: 'id', type: 'str', required: true }], ret: 'dict', scope: 'single',
    run: function (id) { return BF.trash.purge(id).then(function (ok) { return { ok: !!ok, cancelled: !ok }; }); }
  });
  H.register({
    id: 'trash.empty', label: '清空回收站', keywords: 'trash empty 回收站 清空 彻底删除', cat: '数据',
    cap: 'cmd:danger', confirm: false, args: [], ret: 'dict', scope: 'batch',
    run: function () { return BF.trash.empty().then(function (n) { return { ok: n > 0, purged: n, cancelled: n === 0 }; }); }
  });
  H.register({
    id: 'notes.remove', label: '删除便签', keywords: 'note 便签 删除', cat: '便签',
    /* selfUndo：能力内部已经走 BF.act.run 登记了自己的撤销（见 BF.notes.remove），
       代理就只调用、不再挂第二条——挂两条的话第二次 Ctrl+Z 会把同一条便签再插一遍。 */
    cap: 'store:write', selfUndo: true, args: [{ name: 'id', type: 'str', required: true }], ret: null,
    run: function (id) { return BF.notes.remove(id); }
  });
  H.register({
    id: 'notes.update', label: '更新便签', keywords: 'note 便签 编辑', cat: '便签',
    cap: 'store:write',
    args: [{ name: 'id', type: 'str', required: true }, { name: 'patch', type: 'dict', required: true }], ret: null,
    run: function (id, patch) { return BF.notes.update(id, patch || {}); }
  });
  H.register({
    id: 'cfg.set', label: '修改设置', keywords: 'settings 设置 改', cat: '数据',
    cap: 'settings:write', args: [{ name: 'key', type: 'str', required: true }, { name: 'value', type: 'any', required: true }], ret: null,
    /* 写密钥（PRIV_KEYS）不能只凭 settings:write 能力（data 档即可）——
       那是密钥写入的零鉴权旁路。必须 full 档（或 secrets 档）
       + 统一鉴权（BF.ask danger=3 需回复 y），与 TOOLS.settings.set 同政策。 */
    run: function (k, v) {
      if (BF.dsl && BF.dsl.isSecretSettingKey && BF.dsl.isSecretSettingKey(k)) {
        var lv = BF.dsl.permLevel ? BF.dsl.permLevel() : 'read';
        if (lv !== 'full' && lv !== 'secrets') {
          return Promise.resolve({ ok: false, error: '敏感设置（' + k + '）需 full 权限（perm full）' });
        }
        return BF.dsl.secretGate('cfg.set("' + k + '")').then(function (ok) {
          if (!ok) return { ok: false, error: '密钥写入被拒绝（需回复 y 确认）' };
          BF.settings.set(k, v);
          /* 密钥写入的返回值不回显明文：若返回值带 BF.settings.get(k)，
             脚本侧可经返回值直接读回刚写入的密钥。返回值只确认写入
             结果，明文仍仅经 cfg.secret（secrets:read
             能力 + 统一鉴权）通道按需读取。 */
          return { ok: true, written: true };
        });
      }
      /* 'theme' 早在合并成单一 appearance 时就不是设置键：拦住别落死键，指回正道 */
      if (k === 'theme') return { ok: false, error: 'theme 已并入 appearance：换档请用 BF.theme.set("档名") / BF.theme.cycle()' };
      BF.settings.set(k, v); return BF.settings.getCopy(k);
    }
  });
  H.register({
    id: 'cfg.setMany', label: '批量修改设置', keywords: 'settings 设置 批量', cat: '数据',
    cap: 'settings:write', args: [{ name: 'obj', type: 'dict[str,any]', required: true }], ret: 'dict',
    /* 批量内含密钥键时逐键走 cfg.set 同款鉴权 */
    run: function (obj) {
      var keys = Object.keys(obj || {});
      var out = { ok: [], bad: [] };
      return Promise.all(keys.map(function (k) {
        return Promise.resolve(H.invoke('cfg.set', [k, obj[k]])).then(function (r) {
          (r.ok ? out.ok : out.bad).push(r.ok ? k : { k: k, error: r.error });
        });
      })).then(function () { return out; });
    }
  });
  H.register({
    id: 'cfg.setTheme', label: '切换外观', keywords: 'theme 主题 外观 换', cat: '外观',
    cap: 'settings:write', args: [{ name: 'name', type: 'str', required: false }], ret: 'str',
    /* 带档名 = 指定档，不带 = 循环。两条都必须走 BF.skin.*：合法与否由登记表裁决，
       并且要重染。写 settings 里的 'theme' 键是死路（合并后真键只有 appearance，
       且 settings.set 不触发重染），脚本侧照这条路走只会哑着不吭声。 */
    run: function (name) {
      if (name === undefined || name === null || name === '') { BF.theme.cycle(); return BF.skin.get(); }
      if (!BF.skin.set(String(name))) return { ok: false, error: '没有这档外观：' + name + '（可用 ' + (BF.SKINS || []).map(function (k) { return k + '·' + BF.skin.label(k); }).join(' / ') + '）' };
      return BF.skin.get();
    }
  });

  /* ---- 敏感设置读取（cap: secrets:read，独立于 full） ----
     _capAllowed 对 secrets:read 的判定优先级高于 full：
     未显式授权（perm secrets）永不放行。密钥明文通道只有
     本能力——settings.get 直连不得返回密钥明文，否则 read 档
     脚本就能读到 aiApiKey，secrets:read 档位形同虚设。
     密钥集合以 BF.store.PRIV_KEYS 为唯一来源（手写键清单
     必然漂移，aiEndpoint/aiModel 这类键最容易被漏），
     且读取经统一鉴权（BF.ask danger=3 需回复 y）。 */
  H.register({
    id: 'cfg.secret', label: '读取敏感设置明文', keywords: 'secret key 密钥 aiApiKey mimoApiKey', cat: '设置',
    cap: 'secrets:read',
    args: [{ name: 'key', type: 'str', required: true }], ret: 'str', scope: 'single',
    run: function (key) {
      /* PRIV_KEYS 是 Set（BF.store 真源）：用数组 API（indexOf/join）会抛
         TypeError（s.indexOf is not a function），run 同步段即死，
         hub.invoke _runCap 兜成 {ok:false,error:'…indexOf is not
         a function'} —— ctx.settings.secret→cfg.secret 显式明文通道失效，
         技术错误还会外泄给脚本方。必须用 Set API；双形态防御走
         instanceof 守卫（真源理论上不应是数组，守卫防漂移）。 */
      var PRIV = BF.store.PRIV_KEYS instanceof Set ? BF.store.PRIV_KEYS : new Set(BF.store.PRIV_KEYS || []);
      if (!PRIV.has(key)) {
        throw new Error('仅支持敏感键（' + Array.from(PRIV).join('/') + '），其余设置走 settings.get');
      }
      return BF.dsl.secretGate('cfg.secret("' + key + '")').then(function (ok) {
        if (!ok) throw new Error('密钥访问被拒绝（需回复 y 确认）');
        var v = BF.settings.get(key);
        return v === undefined ? '' : String(v);
      });
    }
  });

  /* ---- 读取类（只读档即可） ---- */
  H.register({
    id: 'rd.chapter', label: '跳转到章节', keywords: 'chapter 章节 跳', cat: '阅读',
    cap: 'cmd:read', args: [{ name: 'idx', type: 'int', required: true }], ret: 'promise',
    run: function (i) { return BF.reader.gotoChapter(i); }
  });
  H.register({
    id: 'bk.now', label: '立即备份', keywords: 'backup 备份 快照', cat: '数据',
    cap: 'store:read', args: [], ret: 'promise',
    run: function () { return BF.bk.autoNow(); }
  });

  BF.log && BF.log.info('能力注册：' + H.list().length + ' 项');
})();


/* ============================================================
   工具面板（番茄钟 + 白噪音，两栏合一） =======
   「番茄钟」与「白噪音」合为「工具」小面板：专注 / 环境音 两栏，
   浮窗只此一份。计时状态机（BF.focus）与噪音合成（BF.noise）
   均在各自模块内，本面板只承载界面。 */
BF.tools = (function () {
  const PANEL_ID = 'tools-panel';
  const S = { sec: 'focus' };        /* 栏：focus=专注 | noise=环境音 */

  function ensure() {
    let el = document.getElementById(PANEL_ID);
    if (el) return el;
    el = document.createElement('div');
    el.id = PANEL_ID;
    el.className = 'pk-panel';
    el.innerHTML =
      '<header class="pk-panel__head" style="height:44px;padding:0 var(--sp-4)"><span class="pk-panel__title u-fs-14" >工具</span><div class="pk-panel__actions"><button class="pk-panel__close" data-tools-close data-panel-close aria-label="关闭">' + BF.dom.ICON_CLOSE + '</button></div></header>' +
      '<nav class="pane-tabs" role="tablist" style="padding:0 var(--sp-3);border-bottom:1px solid var(--border)"><button class="pane-tab" role="tab" data-tools-sec="focus" aria-selected="false">专注</button><button class="pane-tab" role="tab" data-tools-sec="noise" aria-selected="false">环境音</button></nav>' +
      '<div class="pk-panel__body" id="tools-body" style="padding:var(--sp-3);overflow-y:auto"></div>';
    document.body.appendChild(el);
    el.querySelectorAll('[data-tools-close]').forEach(function (b) {
      b.addEventListener('click', function () { BF.sheet.close(PANEL_ID); });
    });
    /* 专注/环境音 tab 点击处理器：切 S.sec + render 重绘
       （render 同步 aria-selected 与 body 内容）。按钮为原生
       <button role=tab>，Tab 可聚焦、回车/空格激活，与 BF.diag /
       BF.base 的 pane-tab 委托模式同语义。 */
    el.querySelectorAll('[data-tools-sec]').forEach(function (b) {
      b.addEventListener('click', function () {
        const sec = b.dataset.toolsSec;
        if (sec) { S.sec = sec; render(); try { BF.sheet.setSec(PANEL_ID, sec); } catch (e) {} }
      });
    });
    return el;
  }

  /* 专注栏：番茄钟 */
  function viewFocus() {
    return '<div class="ws-hint u-copy-12" >番茄钟保持专注节奏：点「开始」计时，专注结束自动进入 5 分钟休息；可在设置里开启「专注时自动白噪音」。</div>' +
      '<div style="text-align:center;padding:10px 0">' +
      '<div class="focus-time" id="focus-time" style="font-family:var(--mono);font-size:44px;font-weight:700">25:00</div>' +
      '<div class="focus-label" id="focus-label" style="font-size:13px;color:var(--text-weak);margin:6px 0 14px">专注</div>' +
      '<div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap">' +
      '<button class="btn btn-sm primary" id="focus-toggle" data-focus-toggle>开始</button>' +
      '<button class="btn btn-sm" data-focus-reset>重置</button>' +
      '<button class="btn btn-xs" data-focus-mode="1500">专注 25</button>' +
      '<button class="btn btn-xs" data-focus-mode="3000">专注 50</button>' +
      '<button class="btn btn-xs" data-focus-mode="300">短休 5</button>' +
      '<button class="btn btn-xs" data-focus-mode="900">长休 15</button>' +
      '<button class="btn btn-xs" data-focus-noise>自动白噪音：' + (BF.settings.get('focusAutoNoise') ? '开' : '关') + '</button>' +
      '</div>' +
      /* 今日完成轮数 + 长休节奏提示（真源 FOCUS_CYCLES 日账） */
      (function () {
        let _done = 0;
        try { _done = BF.focus._cyclesToday ? BF.focus._cyclesToday() : 0; } catch (e) {}
        return '<div class="focus-cycles">今日完成 <b>' + _done + '</b> 轮专注' +
          (_done >= 4 ? ' · 已进入长休节奏' : ' · 满 4 轮自动长休 15 分钟') + '</div>';
      })() +
      '</div></div>';
  }

  /* 环境音栏：白噪音 */
  function viewNoise() {
    /* 播放态必须在渲染时就取，不能只在点击回调里补 class：
       否则重开面板、切栏、专注自动播放（BF.focus._applyAutoNoise）之后
       按钮会显示「未播放」，而声音其实在响。 */
    const playing = BF.noise.active();
    return '<div class="ws-hint u-copy-12" >白噪音营造安静背景：选一种环境音即可播放（首次需联网加载），拖动下方滑块调音量，再点一次停止。</div>' +
      '<div class="noise-grid" style="display:grid;grid-template-columns:1fr 1fr;gap:6px">' +
      BF.noise.SOUNDS.map(function (s) {
        return '<button class="btn btn-sm" data-noise="' + s.id + '" aria-pressed="' +
          (playing.indexOf(s.id) >= 0 ? 'true' : 'false') + '">' + s.label + '</button>';
      }).join('') + '</div>' +
      '<div class="u-mt-10" ><input class="u-w-full" type="range" min="0" max="1" step="0.05" value="0.5" data-noise-vol aria-label="音量"/></div>';
  }

  function render() {
    const body = document.getElementById('tools-body');
    if (!body) return;
    document.querySelectorAll('[data-tools-sec]').forEach(function (b) {
      const on = b.dataset.toolsSec === S.sec;
      /* 激活态只写 aria-selected 一个（.active / aria-current 都是多余）：
         CSS 只认它，读屏也只认它。 */
      b.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    /* 诚实声明：工具面板含 AI 相关入口（环境音
       引擎 / 专注联动），密钥边界声明固定在
       面板顶部，随两栏重绘常驻。程序内置的是免费档
       官方 AI（讯飞 lite），自填密钥才谈得上「交出密钥」。 */
    const notice = '<div style="font-size:11px;color:var(--warning-ink);line-height:1.6;margin:0 0 8px">程序内置「纸鸢内置」免费档；自行填写的密钥只存本机设置，导出设置或备份即等于交出密钥。</div>';
    if (S.sec === 'noise') {
      body.innerHTML = notice + viewNoise();
    } else {
      body.innerHTML = notice + viewFocus();
      /* 计时文字 / 按钮态由 BF.focus 统一渲染（与顶栏 chip 同源） */
      BF.focus._render();
    }
  }

  /* sheet.open 对已开面板会重跑 render，这里不必再自带一层
     「已开就 render」（同一条事实写两份必漂移）。
     sec 交给账本记：入口按钮据此区分「换栏」与「关面板」。 */
  function open(sec) {
    if (sec) S.sec = sec;
    ensure();
    BF.sheet.open(PANEL_ID, { sec: S.sec, render: render });
  }
  /* 入口语义（顶栏 chip / 更多菜单 / 微读栏）：正在看这一栏才收，否则换栏。
     必须走 open()：面板骨架由 ensure() 现场生成，绕开它 sheet 找不到节点、静默失败。 */
  function toggle(sec) {
    if (BF.sheet.closable(PANEL_ID, sec || S.sec)) { BF.sheet.close(PANEL_ID); return false; }
    open(sec); return true;
  }

  function isSec(sec) { return S.sec === sec; }

  return { open: open, toggle: toggle, render: render, state: S, isSec: isSec, PANEL_ID: PANEL_ID };
})();

/* ============================================================
   工作台面板（五面板合一） ====================
   基地（数据资产）/ 运维台 / 阅读统计 / 通知中心 / 后台任务
   合为「工作台」一枚大面板：
   左侧栏导航七栏 —— 数据 / 日志 / 进程 / 诊断 / 统计 / 任务 / 通知。
   运维台的「日志」「进程」升为顶级栏，其余子页（概览 / 存储 / 工具）
   收进「诊断」栏；基地的四个子页（总览 / 备份 / 存储 / 环境）整体进
   「数据」栏。视图函数仍在 BF.base / BF.diag 内（render 改为
   栏内容函数），此处只负责骨架与栏间调度。 */
BF.workbench = (function () {
  const PANEL_ID = 'workbench-panel';
  const S = { sec: 'data' };         /* 栏：data/logs/runtime/diag/stats/tasks/noti */
  const NAV = [
    { id: 'data', label: '数据' },
    { id: 'logs', label: '日志', badge: 'logs' },
    { id: 'runtime', label: '进程' },
    { id: 'diag', label: '诊断' },
    { id: 'stats', label: '统计' },
    { id: 'tasks', label: '任务' },
    { id: 'noti', label: '通知' },
  ];
  const esc = function (s) { return BF.dom.esc(s); };

  function ensure() {
    let el = document.getElementById(PANEL_ID);
    if (el) return el;
    el = document.createElement('div');
    el.id = PANEL_ID;
    el.className = 'pk-panel';
    el.innerHTML =
      '<header class="pk-panel__head"><span class="pk-panel__title">工作台</span>' +
      /* 头部健康胶囊与版本：原运维台头部件（全局信号，随栏保留） */
      '<span class="diag-hpill u-pointer" id="diag-health" data-diag-tabgo="logs" title="错误健康度（点击查看日志）" ><i></i><span>检测中…</span></span>' +
      '<span class="diag-hpill" title="当前版本">V' + esc(BF.version || '') + '</span>' +
      '<div class="pk-panel__actions"><button class="pk-panel__close" data-wb-close data-panel-close aria-label="关闭">' + BF.dom.ICON_CLOSE + '</button></div></header>' +
      '<div style="display:flex;flex:1;min-height:0">' +
      '<nav role="navigation" aria-label="工作台栏" style="width:150px;flex:0 0 150px;border-right:1px solid var(--border);padding:var(--sp-2);overflow-y:auto">' +
      NAV.map(function (n) {
        return '<button class="wb-nav__item" data-wb-sec="' + n.id + '">' +
          '<span>' + esc(n.label) + '</span>' +
          (n.badge ? '<span class="pane-tab__n" data-diag-tabn="' + n.badge + '" hidden></span>' : '') +
          '</button>';
      }).join('') + '</nav>' +
      '<div class="pk-panel__body" id="wb-body" style="flex:1;min-width:0;padding:var(--sp-4);overflow-y:auto"></div>' +
      '</div>' +
      '<footer class="pk-panel__foot" id="wb-foot"></footer>';
    document.body.appendChild(el);
    el.querySelectorAll('[data-wb-close]').forEach(function (b) {
      b.addEventListener('click', function () { BF.sheet.close(PANEL_ID); });
    });
    /* 左栏七栏导航点击处理器：切 S.sec + render 重绘
       （render 内 paintNav/paintFoot 与各栏内容渲染，与
       data-diag-tab / data-base-tab 委托链「切状态 + 重绘」
       同语义）。按钮为原生 <button>，Tab 可聚焦、回车/空格激活。 */
    el.querySelectorAll('[data-wb-sec]').forEach(function (b) {
      b.addEventListener('click', function () {
        const sec = b.dataset.wbSec;
        if (sec) { S.sec = sec; render(); try { BF.sheet.setSec(PANEL_ID, sec); } catch (e) {} }
      });
    });
    return el;
  }

  /* 左栏激活态：只写 aria-current，配色由 .wb-nav__item[aria-current="page"] 承担。
     不直接改 style.background/color/fontWeight——内联声明的优先级高于
     一切类选择器，皮肤（素）与主题档都覆盖不动它，切档时左栏颜色会留在旧值。 */
  function paintNav() {
    document.querySelectorAll('[data-wb-sec]').forEach(function (b) {
      b.setAttribute('aria-current', b.dataset.wbSec === S.sec ? 'page' : 'false');
    });
  }

  /* 底栏随栏切换：数据栏给备份快捷动作，诊断栏给修复 / 回基地，
     其余栏只有关闭。动作按钮全部走既有事件委托（data-base-a /
     data-diag-t / data-diag-gobase），不新增绑定路径。 */
  function paintFoot() {
    const f = document.getElementById('wb-foot');
    if (!f) return;
    let acts = '';
    if (S.sec === 'data') {
      acts = '<button class="btn btn-sm primary" data-base-a="backup">立即备份</button>' +
        '<button class="btn btn-sm" data-base-a="export">导出备份</button>';
    } else if (S.sec === 'diag') {
      /* 图标与标签取自 BF.diag 导出（单源），与运维台底栏一致 */
      acts = '<button class="btn btn-sm" data-diag-t="repair">' + (BF.diag && BF.diag.ICON_FIX || '') + '数据修复</button>' +
        '<button class="btn btn-sm" data-diag-gobase="overview">' + (BF.diag && BF.diag.ICON_BASE || '') + '打开基地</button>';
    }
    /* 诚实声明 + 统一 close 委托：底栏「关闭」带 data-panel-close
       走文档级委托，innerHTML 重绘后依然可点（就地绑监听会随重绘丢失）；
       声明常驻底栏。 */
    f.innerHTML = acts + '<span class="topbar-spacer"></span>' +
      '<span style="font-size:11px;color:var(--warning-ink)">内置 API 密钥仅限本个人版本使用；导出/分享/上传即泄露</span>' +
      '<button class="btn btn-sm" data-wb-close data-panel-close>关闭</button>';
  }

  /* 统计栏：只出骨架，内容渲染由 BF.statsPanel 承担 */
  function renderStats() {
    const body = document.getElementById('wb-body');
    if (!body) return;
    body.innerHTML =
      '<div class="stats-nums" id="stats-nums" style="font-size:12px;color:var(--text-dim);margin-bottom:8px"></div>' +
      /* 热力窗口切换 + CSV 导出控件（激活态 aria-pressed，样式走 CSS 类） */
      '<div class="stat-ctrl">' +
      '<h4 style="font-size:11px;color:var(--text-weak);margin:0" id="stat-days-title">近 14 天</h4>' +
      '<div class="stat-ctrl__btns">' +
      '<button class="btn btn-xs stat-range-btn" data-stat-range="14" aria-pressed="true">14 天</button>' +
      '<button class="btn btn-xs stat-range-btn" data-stat-range="30" aria-pressed="false">30 天</button>' +
      '<button class="btn btn-xs stat-range-btn" data-stat-range="90" aria-pressed="false">90 天</button>' +
      '<button class="btn btn-xs" data-stat-csv>导出 CSV</button>' +
      '</div></div>' +
      '<div class="stat-days" id="stat-days" style="display:flex;gap:3px;align-items:flex-end;height:60px"></div>' +
      '<div id="goal-display" style="margin-top:12px;padding-top:10px;border-top:1px solid var(--border)"></div>' +
      /* 今日专注块骨架（内容由 BF.statsPanel 渲染） */
      '<div id="stat-focus" style="margin-top:10px;padding-top:8px;border-top:1px solid var(--border)"></div>' +
      '<h4 style="font-size:11px;color:var(--text-weak);margin:12px 0 6px">各书阅读时长</h4>' +
      '<div id="stats-books"></div>' +
      /* 时长口径如实写明（回收站/彻底删除后的归属） */
      '<div class="stat-scope">时长口径：书移入回收站后，历史时长仍计入总时长与按书列表；彻底删除后按书记录移除，已计入的日账与总时长不变。</div>';
    if (BF.statsPanel && BF.statsPanel.render) BF.statsPanel.render();
  }

  /* 任务栏：只出骨架，内容渲染由 BF.topStatus.paintTasksBody 承担 */
  function renderTasks() {
    const body = document.getElementById('wb-body');
    if (!body) return;
    body.innerHTML = '<div id="bf-tasks-body" style="font-size:12px;min-height:60px"></div>';
    if (BF.topStatus && BF.topStatus.paintTasksBody) BF.topStatus.paintTasksBody();
  }

  /* 通知栏：只出骨架，内容区整体滚动，渲染由 BF.notiCenter.render 承担 */
  function renderNoti() {
    const body = document.getElementById('wb-body');
    if (!body) return;
    body.innerHTML =
      '<div id="noti-center-body"></div>' +
      '<div style="display:flex;gap:6px;margin-top:8px"><button class="btn btn-xs" data-noti-clear>清空</button></div>';
    if (BF.notiCenter && BF.notiCenter.render) BF.notiCenter.render();
  }

  function render() {
    /* F-07：每栏切换都刷新健康胶囊，不再只在诊断栏更新 */
    try { if (BF.diag && BF.diag.paintHealth) BF.diag.paintHealth(); } catch (e) {}
    paintNav();
    paintFoot();
    if (S.sec === 'data') {
      if (BF.base && BF.base.render) BF.base.render();
    } else if (S.sec === 'logs' || S.sec === 'runtime') {
      if (BF.diag && BF.diag.render) {
        BF.diag.state.tab = S.sec;
        BF.diag.render();
      }
    } else if (S.sec === 'diag') {
      if (BF.diag && BF.diag.render) {
        /* 回到诊断栏：复原最后停留的子页（不落在已升格的日志 / 进程上） */
        BF.diag.state.tab = (BF.diag.sub && BF.diag.sub()) || 'overview';
        BF.diag.render();
      }
    } else if (S.sec === 'stats') {
      renderStats();
    } else if (S.sec === 'tasks') {
      renderTasks();
    } else if (S.sec === 'noti') {
      renderNoti();
    }
  }

  /* 顶栏 chip 重定向到已开面板时靠的就是「已开也重跑 render」（BF.sheet 账本承担），
     所以这里没有已开分支。open() 只收 sec：全部调用
     （顶栏 chip / wsUI 壳 / diag 路由 / base 路由）均只传 sec。 */
  function open(sec) {
    if (sec) S.sec = sec;
    ensure();
    BF.sheet.open(PANEL_ID, { sec: S.sec, render: render });
  }
  /* 入口语义：栏对得上才关（顶栏「阅读统计」停在通知栏时是切栏，不是关面板）。
     走 open() 而不是 sheet.open()：工作台骨架由 ensure() 现场生成。 */
  function toggle(sec) {
    if (BF.sheet.closable(PANEL_ID, sec || S.sec)) { BF.sheet.close(PANEL_ID); return false; }
    open(sec); return true;
  }

  function close() { BF.sheet.close(PANEL_ID); }
  function isSec(sec) { return S.sec === sec; }
  function isDiagSec() { return S.sec === 'logs' || S.sec === 'runtime' || S.sec === 'diag'; }

  return { open: open, toggle: toggle, close: close, render: render, state: S, isSec: isSec, isDiagSec: isDiagSec, PANEL_ID: PANEL_ID };
})();

/* ============================================================
   工具 / 工作台 外部契约壳 =================
   ws-* 四枚方法名转发壳：浮窗功能已收进上述两枚面板，此处只保留
   方法名契约（顶栏 chip、命令面板都在直接调用这些名字），转发到合并后的面板——
   既有调用点一行不改、调用不报错、入口不双份。
   转发语义：目标栏已开则关，否则开（或切到对应栏）。 */
BF.wsUI = (function () {
  /* 开关判据只在 BF.sheet 一处（账本 + 栈顶 + 栏位），
     这里不重复写一份，只留「入口 → 面板 + 栏」的映射。 */
  function entry(panel, sec) {
    if (!panel || !panel.toggle) return false;
    return panel.toggle(sec);
  }
  return {
    toggleFocus: function () { return entry(BF.tools, 'focus'); },
    toggleNoise: function () { return entry(BF.tools, 'noise'); },
    /* 统计 / 通知已摘成独立面板：入口直接落到各自外壳，
       不再借工作台「统计 / 通知」栏（工作台骨架仍承载数据 / 诊断 / 日志各栏）。 */
    toggleStats: function () { return entry(BF.statsPanel, 'toggle'); },
    openNotiCenter: function () { return entry(BF.notiCenter, 'toggle'); },
  };
})();

