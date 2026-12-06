/**
 * 最小接入示例 —— 把 drop-in/ 复制到任意子目录后即可直接跑。
 * 只依赖 react + 一次 CSS import；不需要 Tailwind、不需要 Vite alias。
 */
import React, { useState } from 'react';
import {
  MaterialThemeProvider, useMaterialTheme,
  MaterialButton, MaterialSwitch, MaterialDialog,
} from './index';
import './aosp/tokens.generated.css';

function Panel() {
  const [open, setOpen] = useState(false);
  const [on, setOn] = useState(false);
  const { tokens, generation } = useMaterialTheme();
  return (
    <div style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 16,
                  background: tokens.colors.colorBackground }}>
      <div style={{ color: tokens.colors.textColorPrimary }}>MD1 / MD2 drop-in · 当前 {generation}</div>
      <MaterialButton variant="contained" onClick={() => setOpen(true)}>打开对话框</MaterialButton>
      <MaterialSwitch checked={on} onChange={setOn} label="示例开关" />
      <MaterialDialog
        open={open} title="复制即用" body="这是从 drop-in/ 直接渲染的对话框。"
        confirmLabel="好" cancelLabel="关闭"
        onConfirm={() => setOpen(false)} onClose={() => setOpen(false)}
      />
    </div>
  );
}

export default function Demo() {
  return (
    <MaterialThemeProvider generation="md2" mode="light">
      <Panel />
    </MaterialThemeProvider>
  );
}
