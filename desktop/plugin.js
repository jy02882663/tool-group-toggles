/**
 * tool-group-toggles v1.0.1 — 标准桌面插件（unified package 的 desktop 半边）
 * 输入框上方工具组开关行，自动发现全部 MCP server，可勾选显隐。
 * ─────────────────────────────────────────────────────────────────────────
 * 形态: 标准包 $HERMES_HOME/plugins/tool-group-toggles/
 *         ├── plugin.yaml
 *         └── desktop/plugin.js  ← 本文件
 *
 * 缝:   composer.top（卡片内、输入框正上方）
 *
 * 数据: GET  /api/mcp/servers                 → 自动发现全部已配置 server
 *       PUT  /api/mcp/servers/<name>/enabled   → 切 enabled
 *
 * 显隐: 行末 ⚙ 按钮展开选择面板，勾选/取消勾选控制哪些组出现在主行。
 *       选择持久化到 localStorage（键 hermes.tool-group-toggles.visible），
 *       首次安装默认全选。
 *
 * 平台限制: blob 加载只认 @hermes/plugin-sdk / react / react/jsx-runtime，
 *       不能拆出独立配置文件。
 */

import { COMPOSER_AREAS, Switch, cn } from '@hermes/plugin-sdk'
import { useEffect, useState } from 'react'
import { jsx } from 'react/jsx-runtime'

const STORAGE_KEY = 'hermes.tool-group-toggles.visible'

// ── API ────────────────────────────────────────────────────────────
function hermesApi(request) {
  const api = typeof window !== 'undefined' && window.hermesDesktop && window.hermesDesktop.api
  if (!api) throw new Error('window.hermesDesktop.api unavailable')
  return api(request)
}

function listMcpServers() {
  return hermesApi({ path: '/api/mcp/servers' })
}

function setMcpServerEnabled(name, enabled) {
  return hermesApi({
    path: '/api/mcp/servers/' + encodeURIComponent(name) + '/enabled',
    method: 'PUT',
    body: { enabled: enabled }
  })
}

// ── 组件 ───────────────────────────────────────────────────────────
function ToolGroupToggles() {
  const [allServers, setAllServers] = useState(null)
  const [visible, setVisible] = useState(null)
  const [pickerOpen, setPickerOpen] = useState(false)

  // 拉全部 MCP server + 读本地选择
  useEffect(() => {
    listMcpServers()
      .then((out) => {
        const all = (out && out.servers) || []
        setAllServers(all)

        let sel
        try {
          const raw = localStorage.getItem(STORAGE_KEY)
          sel = raw ? JSON.parse(raw) : all.map((s) => s.name)
        } catch {
          sel = all.map((s) => s.name)
        }
        const names = new Set(all.map((s) => s.name))
        setVisible(sel.filter((n) => names.has(n)))
      })
      .catch(() => {
        setAllServers([])
        setVisible([])
      })
  }, [])

  // 切换某组 on/off
  const toggleEnabled = (name, value) => {
    setAllServers((prev) =>
      prev ? prev.map((s) => (s.name === name ? { ...s, enabled: value } : s)) : prev
    )
    setMcpServerEnabled(name, value).catch(() => {
      setAllServers((prev) =>
        prev ? prev.map((s) => (s.name === name ? { ...s, enabled: !value } : s)) : prev
      )
      listMcpServers()
        .then((out) => setAllServers((out && out.servers) || []))
        .catch(() => {})
    })
  }

  // 切换某组显隐
  const toggleVisibility = (name, show) => {
    setVisible((prev) => {
      const next = show
        ? [...new Set([...(prev || []), name])]
        : (prev || []).filter((n) => n !== name)
      try { localStorage.setItem(STORAGE_KEY, JSON.stringify(next)) } catch {}
      return next
    })
  }

  if (!allServers || !visible) return null
  const shown = allServers.filter((s) => visible.includes(s.name))
  if (shown.length === 0 && !pickerOpen) return null

  return jsx(
    'div',
    {
      'data-tool-group-toggles': '',
      className: 'flex flex-col',
      children: [
        // ── 主行：可见的组 + 齿轮按钮 ──
        jsx(
          'div',
          {
            className: 'flex flex-wrap items-center gap-1.5 px-2 py-1.5',
            children: [
              ...shown.map((s) =>
                jsx(
                  'div',
                  {
                    key: s.name,
                    className: cn(
                      'flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-xs font-medium transition-colors',
                      s.enabled
                        ? 'border-primary/60 bg-primary/15 text-foreground'
                        : 'border-border/40 bg-muted/20 text-muted-foreground'
                    ),
                    title: s.name + ': ' + (s.enabled ? 'on' : 'off'),
                    children: [
                      jsx('span', { className: 'select-none', children: s.name }),
                      jsx(Switch, {
                        checked: !!s.enabled,
                        onCheckedChange: (v) => toggleEnabled(s.name, v),
                        className: 'scale-75'
                      })
                    ]
                  }
                )
              ),
              // 齿轮
              jsx(
                'button',
                {
                  type: 'button',
                  onClick: () => setPickerOpen((p) => !p),
                  className:
                    'ml-auto flex h-5 w-5 items-center justify-center rounded text-[10px] text-muted-foreground hover:text-foreground hover:bg-muted/40 transition-colors select-none',
                  title: pickerOpen ? '关闭' : '管理显示的工具组',
                  children: pickerOpen ? '✕' : '⚙'
                }
              )
            ]
          }
        ),
        // ── 选择面板（点齿轮展开）──
        pickerOpen && allServers.length > 0
          ? jsx(
              'div',
              {
                className: 'border-t border-border/20 px-2 py-1.5',
                children: [
                  jsx('div', {
                    className: 'text-[10px] text-muted-foreground mb-1 select-none',
                    children: '勾选要显示的工具组'
                  }),
                  ...allServers.map((s) =>
                    jsx(
                      'label',
                      {
                        key: s.name,
                        className:
                          'flex items-center gap-1.5 px-1 py-0.5 text-xs cursor-pointer rounded hover:bg-muted/30',
                        children: [
                          jsx(
                            'input',
                            {
                              type: 'checkbox',
                              checked: visible.includes(s.name),
                              onChange: (e) => toggleVisibility(s.name, e.target.checked),
                              className: 'accent-primary scale-90'
                            }
                          ),
                          jsx('span', { className: 'select-none', children: s.name })
                        ]
                      }
                    )
                  )
                ]
              }
            )
          : null
      ]
    }
  )
}

export default {
  id: 'tool-group-toggles',
  name: '工具组开关行（composer 输入框上方）',
  register: function (ctx) {
    ctx.register({
      id: 'tool-group-toggles-row',
      area: COMPOSER_AREAS.top,
      render: () => jsx(ToolGroupToggles, {})
    })
  }
}
