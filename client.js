window.__ModuleLoader__.load({
  id: 'dsh-opencode-cost',
  factory(require) {
    const React = require('react');
    const h = React.createElement;
    const { useState, useEffect, useCallback, useRef } = React;

    const API = '/opencode-cost/usage';
    const POP_WIDTH = 320;

    // ── 数据 ──────────────────────────────────────────────────────────────

    function useGoUsage() {
      const [state, setState] = useState({ loading: true, error: null, windows: null, fetchedAt: null });

      const load = useCallback(async () => {
        setState((s) => ({ ...s, loading: true, error: null }));
        try {
          const res = await fetch(API, { headers: { accept: 'application/json' } });
          if (!res.ok) {
            setState((s) => ({ ...s, loading: false, error: '请求失败 (HTTP ' + res.status + ')' }));
            return;
          }
          const text = await res.text();
          let data;
          try { data = text ? JSON.parse(text) : {}; }
          catch { setState((s) => ({ ...s, loading: false, error: '响应不是有效 JSON' })); return; }
          if (!data.ok) {
            setState((s) => ({
              ...s,
              loading: false,
              error: data.error || '查询失败',
              windows: data.windows || s.windows,
              fetchedAt: data.fetchedAt || s.fetchedAt,
            }));
            return;
          }
          setState({
            loading: false,
            error: null,
            windows: data.windows || null,
            fetchedAt: data.fetchedAt || Date.now(),
          });
        } catch (e) {
          setState((s) => ({ ...s, loading: false, error: String(e && e.message ? e.message : e) }));
        }
      }, []);

      useEffect(() => { load(); }, [load]);
      useEffect(() => {
        const id = setInterval(load, 5 * 60 * 1000);
        return () => clearInterval(id);
      }, [load]);

      return { ...state, refresh: load };
    }

    // ── 小工具 ────────────────────────────────────────────────────────────

    function pad2(n) { return String(n).padStart(2, '0'); }

    function pctOf(w) {
      if (!w || typeof w.percent !== 'number' || !Number.isFinite(w.percent)) return null;
      return Math.max(0, Math.min(100, w.percent));
    }

    function clockText(ts) {
      const d = new Date(ts);
      if (Number.isNaN(d.getTime())) return '';
      return pad2(d.getHours()) + ':' + pad2(d.getMinutes());
    }

    function resetText(iso) {
      const d = new Date(iso);
      if (Number.isNaN(d.getTime())) return '';
      return '重置 ' + (d.getMonth() + 1) + '/' + d.getDate() + ' ' + pad2(d.getHours()) + ':' + pad2(d.getMinutes());
    }

    function summaryText(windows) {
      const parts = [];
      const r = windows && windows.rolling;
      const w = windows && windows.weekly;
      const m = windows && windows.monthly;
      if (r && typeof r.percent === 'number') parts.push('5 小时 ' + Math.round(r.percent) + '%');
      if (w && typeof w.percent === 'number') parts.push('本周 ' + Math.round(w.percent) + '%');
      if (m && typeof m.percent === 'number') parts.push('本月 ' + Math.round(m.percent) + '%');
      return parts.join(' · ');
    }

    function usageColor(pct) {
      if (pct === null) return 'var(--dsw-alias-state-idle-primary)';
      if (pct >= 90) return 'var(--dsw-alias-state-error-primary)';
      if (pct >= 70) return 'var(--dsw-alias-state-warn-primary)';
      return 'var(--dsw-alias-state-success-primary)';
    }

    // ── 组件 ──────────────────────────────────────────────────────────────

    /** 一条进度条。pct 为已用百分比(0-100)，null 表示暂无数据。 */
    function Bar({ pct, height = 6 }) {
      const value = pct === null ? 0 : pct;
      return h('div', {
        style: {
          flex: '1 1 auto', minWidth: 0, height: height + 'px', borderRadius: '999px',
          background: 'var(--dsw-alias-bg-layer-2)', overflow: 'hidden',
        },
      },
        h('div', {
          style: {
            width: value + '%', height: '100%', borderRadius: '999px',
            background: usageColor(pct),
            transition: 'width .35s ease, background .2s ease',
          },
        }),
      );
    }

    /** 侧边栏里的一行:窗口标签 + 细进度条 + 百分比。 */
    function MiniRow({ label, pct }) {
      return h('div', {
        style: { display: 'flex', alignItems: 'center', gap: '4px', height: '13px' },
      },
        h('span', {
          style: {
            flex: 'none', width: '15px', fontSize: '10px', fontWeight: 600,
            color: 'var(--dsw-alias-label-secondary)',
          },
        }, label),
        h(Bar, { pct, height: 5 }),
        h('span', {
          style: {
            flex: 'none', width: '27px', textAlign: 'right', fontSize: '10px', fontWeight: 600,
            fontVariantNumeric: 'tabular-nums', color: 'var(--dsw-alias-label-primary)',
          },
        }, pct === null ? '—' : Math.round(pct) + '%'),
      );
    }

    /** 浮层里的一块用量:标题 + 进度条 + 重置时间。 */
    function UsageBlock({ w, label }) {
      const pct = pctOf(w);
      const reset = w && w.resetsAt ? resetText(w.resetsAt) : '';
      return h('div', { style: { marginBottom: '12px' } },
        h('div', {
          style: { display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: '8px', marginBottom: '5px' },
        },
          h('span', { style: { fontSize: '12px', fontWeight: 500 } }, label),
          h('span', {
            style: {
              fontSize: '13px', fontWeight: 600, fontVariantNumeric: 'tabular-nums',
              color: 'var(--dsw-alias-label-primary)',
            },
          }, pct === null ? '—' : Math.round(pct) + '%'),
        ),
        h(Bar, { pct, height: 8 }),
        reset
          ? h('div', { style: { fontSize: '10px', color: 'var(--dsw-alias-label-secondary)', marginTop: '4px' } }, reset)
          : null,
      );
    }

    // ── 主组件 ────────────────────────────────────────────────────────────

    function Providers(props) {
      const { loading, error, windows, fetchedAt, refresh } = useGoUsage();
      const wide = !(props && props.wide === false);
      const [open, setOpen] = useState(false);
      const [hover, setHover] = useState(false);
      const [pos, setPos] = useState({ left: 16, bottom: 48 });
      const wrapRef = useRef(null);
      const btnRef = useRef(null);

      const place = useCallback(() => {
        const el = btnRef.current;
        if (!el || typeof window === 'undefined') return;
        const rect = el.getBoundingClientRect();
        const left = Math.max(8, Math.min(rect.right + 10, window.innerWidth - POP_WIDTH - 8));
        const bottom = Math.max(8, window.innerHeight - rect.bottom);
        setPos({ left, bottom });
      }, []);

      const openPanel = useCallback(() => {
        place();
        setOpen(true);
        refresh();
      }, [place, refresh]);

      const toggle = useCallback(() => {
        if (open) setOpen(false);
        else openPanel();
      }, [open, openPanel]);

      useEffect(() => {
        if (!open) return undefined;
        const onDocDown = (e) => {
          if (wrapRef.current && !wrapRef.current.contains(e.target)) setOpen(false);
        };
        document.addEventListener('mousedown', onDocDown);
        window.addEventListener('resize', place);
        window.addEventListener('scroll', place, true);
        return () => {
          document.removeEventListener('mousedown', onDocDown);
          window.removeEventListener('resize', place);
          window.removeEventListener('scroll', place, true);
        };
      }, [open, place]);

      const rollingPct = pctOf(windows && windows.rolling);
      const weeklyPct = pctOf(windows && windows.weekly);

      const summary = summaryText(windows);
      const title = 'OpenCode Go 额度'
        + (summary ? '\n' + summary : '')
        + (error ? '\n' + error : '')
        + '\n点击查看全部用量';

      const hasData = !!(windows && (windows.rolling || windows.weekly || windows.monthly));

      let body;
      if (hasData) {
        body = h('div', null,
          h(UsageBlock, { w: windows.rolling, label: '滚动窗口 (5 小时)' }),
          h(UsageBlock, { w: windows.weekly, label: '本周' }),
          h(UsageBlock, { w: windows.monthly, label: '本月' }),
          error ? h('div', { style: { marginTop: '8px', fontSize: '11px', color: 'var(--dsw-alias-state-error-primary)', wordBreak: 'break-word' } }, error) : null,
        );
      } else if (loading) {
        body = h('div', { style: { padding: '14px 0', color: 'var(--dsw-alias-label-secondary)' } }, '加载中…');
      } else if (error) {
        body = h('div', { style: { padding: '14px 0', fontSize: '11px', color: 'var(--dsw-alias-state-error-primary)', wordBreak: 'break-word' } }, error);
      } else {
        body = h('div', { style: { padding: '14px 0', color: 'var(--dsw-alias-label-secondary)' } }, '无额度数据');
      }

      return h('div', {
        ref: wrapRef,
        style: {
          position: 'relative', display: 'flex', alignItems: 'center',
          flex: wide ? '1 1 auto' : 'none', minWidth: 0, margin: '4px 2px',
        },
      },
        h('button', {
          ref: btnRef,
          type: 'button',
          onClick: toggle,
          onMouseEnter: () => setHover(true),
          onMouseLeave: () => setHover(false),
          title,
          'aria-label': 'OpenCode Go 额度',
          'aria-expanded': open,
          style: {
            display: 'flex', alignItems: 'center', justifyContent: 'flex-start',
            gap: '8px', height: '36px', width: wide ? '100%' : '34px',
            padding: wide ? '0 6px' : '0', margin: 0, boxSizing: 'border-box',
            border: '1px solid transparent', borderRadius: '10px',
            background: (hover || open) ? 'var(--dsw-alias-bg-layer-2)' : 'transparent',
            color: 'var(--dsw-alias-label-primary)', cursor: 'pointer', font: 'inherit',
          },
        },
          wide
            ? [
                h('span', {
                  key: 'brand',
                  style: {
                    flex: 'none', fontSize: '10px', fontWeight: 700, letterSpacing: '0.02em',
                    whiteSpace: 'nowrap', color: 'var(--dsw-alias-label-primary)',
                  },
                }, 'OPENCODE GO'),
                h('div', {
                  key: 'bars',
                  style: {
                    flex: '1 1 auto', minWidth: 0, display: 'flex',
                    flexDirection: 'column', gap: '2px',
                  },
                },
                  h(MiniRow, { label: '5h', pct: rollingPct }),
                  h(MiniRow, { label: '周', pct: weeklyPct }),
                ),
              ]
            : h('div', { style: { display: 'flex', flexDirection: 'column', gap: '4px', width: '30px' } },
                h(Bar, { pct: rollingPct, height: 4 }),
                h(Bar, { pct: weeklyPct, height: 4 }),
              ),
        ),

        open ? h('div', {
          style: {
            position: 'fixed',
            left: pos.left + 'px',
            bottom: pos.bottom + 'px',
            zIndex: 10000,
            width: POP_WIDTH + 'px',
            maxWidth: 'calc(100vw - 16px)',
            boxSizing: 'border-box',
            padding: '12px',
            borderRadius: '14px',
            background: 'var(--dsw-alias-bg-overlay)',
            border: '1px solid var(--dsw-alias-border-l2)',
            boxShadow: '0 12px 32px rgba(0, 0, 0, 0.22)',
            color: 'var(--dsw-alias-label-primary)',
            fontSize: '12px',
            lineHeight: 1.5,
          },
        },
          h('div', { style: { display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '10px' } },
            h('div', { style: { display: 'flex', flexDirection: 'column', minWidth: 0, lineHeight: 1.25, flex: '1 1 auto' } },
              h('span', { style: { fontSize: '13px', fontWeight: 600 } }, 'OpenCode Go 额度'),
              h('span', { style: { fontSize: '10px', color: 'var(--dsw-alias-label-secondary)' } },
                loading ? '刷新中…' : fetchedAt ? '更新于 ' + clockText(fetchedAt) : '',
              ),
            ),
            h('button', {
              type: 'button',
              onClick: refresh,
              title: '刷新额度',
              style: {
                marginLeft: 'auto', flex: 'none', padding: '3px 8px', font: 'inherit', fontSize: '11px',
                cursor: 'pointer', border: '1px solid var(--dsw-alias-border-l2)', borderRadius: '7px',
                background: 'transparent', color: 'var(--dsw-alias-label-primary)',
              },
            }, '刷新'),
          ),
          h('div', { style: { fontSize: '10px', color: 'var(--dsw-alias-label-secondary)', marginBottom: '8px' } }, '配额已用比例'),
          body,
        ) : null,
      );
    }

    return {
      inject: ['slots'],
      apply(ctx) {
        ctx.slots.inject('sidebar.footer.action', () => ctx.slots.register({
          name: 'sidebar.footer.action',
          id: 'opencode-cost',
          order: 100,
          label: 'OpenCode Go 额度',
        }, Providers));
      },
    };
  },
});
