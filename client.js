window.__ModuleLoader__.load({
  id: 'dsh-opencode-cost',
  factory(require) {
    const React = require('react');
    const h = React.createElement;
    const { useState, useEffect, useCallback, useRef } = React;

    const API = '/opencode-cost/usage';
    const POP_WIDTH = 320;
    const WINDOWS = [['rolling', '5 小时'], ['weekly', '本周'], ['monthly', '本月']];
    const DETAILS = [['rolling', '滚动窗口 (5 小时)'], ['weekly', '本周'], ['monthly', '本月']];

    const ERROR_STYLE = {
      fontSize: '11px',
      color: 'var(--dsw-alias-state-error-primary)',
      wordBreak: 'break-word',
    };
    const MUTED_STYLE = {
      padding: '14px 0',
      color: 'var(--dsw-alias-label-secondary)',
    };
    const POPOVER_STYLE = {
      position: 'fixed',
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
    };

    const pad2 = (n) => String(n).padStart(2, '0');

    const timeText = (value, label = '') => {
      const date = new Date(value);
      if (Number.isNaN(date.getTime())) return '';
      const time = pad2(date.getHours()) + ':' + pad2(date.getMinutes());
      return label ? label + (date.getMonth() + 1) + '/' + date.getDate() + ' ' + time : time;
    };

    const pctOf = (w) => {
      if (!w || typeof w.percent !== 'number' || !Number.isFinite(w.percent)) return null;
      return Math.max(0, Math.min(100, w.percent));
    };

    const summaryText = (windows) => windows
      ? WINDOWS
          .filter(([key]) => typeof windows[key]?.percent === 'number')
          .map(([key, label]) => label + ' ' + Math.round(windows[key].percent) + '%')
          .join(' · ')
      : '';

    const usageColor = (pct) => {
      if (pct === null) return 'var(--dsw-alias-state-idle-primary)';
      if (pct >= 90) return 'var(--dsw-alias-state-error-primary)';
      if (pct >= 70) return 'var(--dsw-alias-state-warn-primary)';
      return 'var(--dsw-alias-state-success-primary)';
    };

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
        } catch (error) {
          setState((s) => ({ ...s, loading: false, error: String(error && error.message ? error.message : error) }));
        }
      }, []);

      useEffect(() => {
        load();
        const id = setInterval(load, 5 * 60 * 1000);
        return () => clearInterval(id);
      }, [load]);

      return { ...state, refresh: load };
    }

    function Bar({ pct, height = 6 }) {
      return h('div', {
        style: {
          flex: '1 1 auto', minWidth: 0, height: height + 'px', borderRadius: '999px',
          background: 'var(--dsw-alias-bg-layer-2)', overflow: 'hidden',
        },
      },
        h('div', {
          style: {
            width: (pct === null ? 0 : pct) + '%', height: '100%', borderRadius: '999px',
            background: usageColor(pct), transition: 'width .35s ease, background .2s ease',
          },
        }),
      );
    }

    function MiniRow({ label, pct }) {
      return h('div', { style: { display: 'flex', alignItems: 'center', gap: '4px', height: '13px' } },
        h('span', {
          style: { flex: 'none', width: '15px', fontSize: '10px', fontWeight: 600, color: 'var(--dsw-alias-label-secondary)' },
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

    function UsageBlock({ w, label }) {
      const pct = pctOf(w);
      const reset = w && w.resetsAt ? timeText(w.resetsAt, '重置 ') : '';
      return h('div', { style: { marginBottom: '12px' } },
        h('div', {
          style: { display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: '8px', marginBottom: '5px' },
        },
          h('span', { style: { fontSize: '12px', fontWeight: 500 } }, label),
          h('span', {
            style: { fontSize: '13px', fontWeight: 600, fontVariantNumeric: 'tabular-nums', color: 'var(--dsw-alias-label-primary)' },
          }, pct === null ? '—' : Math.round(pct) + '%'),
        ),
        h(Bar, { pct, height: 8 }),
        reset ? h('div', { style: { fontSize: '10px', color: 'var(--dsw-alias-label-secondary)', marginTop: '4px' } }, reset) : null,
      );
    }

    function Providers(props) {
      const { loading, error, windows, fetchedAt, refresh } = useGoUsage();
      const wide = props?.wide !== false;
      const [open, setOpen] = useState(false);
      const [hover, setHover] = useState(false);
      const [pos, setPos] = useState({ left: 16, bottom: 48 });
      const wrapRef = useRef(null);
      const btnRef = useRef(null);

      const place = useCallback(() => {
        const rect = btnRef.current?.getBoundingClientRect();
        if (!rect) return;
        setPos({
          left: Math.max(8, Math.min(rect.right + 10, window.innerWidth - POP_WIDTH - 8)),
          bottom: Math.max(8, window.innerHeight - rect.bottom),
        });
      }, []);

      const toggle = () => {
        if (open) {
          setOpen(false);
          return;
        }
        place();
        setOpen(true);
        refresh();
      };

      useEffect(() => {
        if (!open) return undefined;
        const onDocDown = (event) => {
          if (wrapRef.current && !wrapRef.current.contains(event.target)) setOpen(false);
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

      const rollingPct = pctOf(windows?.rolling);
      const weeklyPct = pctOf(windows?.weekly);
      const summary = summaryText(windows);
      const title = 'OpenCode Go 额度'
        + (summary ? '\n' + summary : '')
        + (error ? '\n' + error : '')
        + '\n点击查看全部用量';
      const hasData = !!(windows && (windows.rolling || windows.weekly || windows.monthly));

      const body = hasData
        ? h('div', null,
            ...DETAILS.map(([key, label]) => h(UsageBlock, { key, w: windows[key], label })),
            error ? h('div', { style: { marginTop: '8px', ...ERROR_STYLE } }, error) : null,
          )
        : loading
          ? h('div', { style: MUTED_STYLE }, '加载中…')
          : error
            ? h('div', { style: { padding: '14px 0', ...ERROR_STYLE } }, error)
            : h('div', { style: MUTED_STYLE }, '无额度数据');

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
                  style: { flex: '1 1 auto', minWidth: 0, display: 'flex', flexDirection: 'column', gap: '2px' },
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
          style: { ...POPOVER_STYLE, left: pos.left + 'px', bottom: pos.bottom + 'px' },
        },
          h('div', { style: { display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '10px' } },
            h('div', { style: { display: 'flex', flexDirection: 'column', minWidth: 0, lineHeight: 1.25, flex: '1 1 auto' } },
              h('span', { style: { fontSize: '13px', fontWeight: 600 } }, 'OpenCode Go 额度'),
              h('span', { style: { fontSize: '10px', color: 'var(--dsw-alias-label-secondary)' } },
                loading ? '刷新中…' : fetchedAt ? '更新于 ' + timeText(fetchedAt) : '',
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
