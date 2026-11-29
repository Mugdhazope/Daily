import { useMantineColorScheme } from '@mantine/core'
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'

interface SpendingTrendChartProps {
  data: { date: string; label: string; amount: number }[]
  height?: number
}

export function SpendingTrendChart({ data, height = 200 }: SpendingTrendChartProps) {
  const { colorScheme } = useMantineColorScheme()
  const muted = colorScheme === 'dark' ? '#9AA3B5' : '#6B7285'
  const grid = colorScheme === 'dark' ? 'rgba(255,255,255,0.06)' : 'rgba(99,91,255,0.08)'
  const tooltipBg =
    colorScheme === 'dark' ? 'rgba(20, 22, 37, 0.92)' : 'rgba(255,255,255,0.95)'

  return (
    <ResponsiveContainer width="100%" height={height}>
      <AreaChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
        <defs>
          <linearGradient id="spendFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#A78BFA" stopOpacity={0.45} />
            <stop offset="55%" stopColor="#78B8FF" stopOpacity={0.12} />
            <stop offset="100%" stopColor="#55DDA0" stopOpacity={0.02} />
          </linearGradient>
        </defs>
        <CartesianGrid stroke={grid} vertical={false} strokeDasharray="3 6" />
        <XAxis
          dataKey="label"
          tick={{ fill: muted, fontSize: 10 }}
          axisLine={false}
          tickLine={false}
          interval="preserveStartEnd"
        />
        <YAxis
          tick={{ fill: muted, fontSize: 10 }}
          axisLine={false}
          tickLine={false}
          width={36}
          tickFormatter={(v) => (v >= 1000 ? `${Math.round(v / 1000)}k` : `${v}`)}
        />
        <Tooltip
          formatter={(value) => [`₹${Number(value).toLocaleString('en-IN')}`, 'Spent']}
          contentStyle={{
            borderRadius: 14,
            border: '1px solid rgba(255,255,255,0.12)',
            background: tooltipBg,
            backdropFilter: 'blur(12px)',
            fontSize: 12,
            boxShadow: '0 12px 32px rgba(0,0,0,0.25)',
          }}
        />
        <Area
          type="monotone"
          dataKey="amount"
          stroke="#B8A4FF"
          strokeWidth={2.5}
          fill="url(#spendFill)"
          animationDuration={700}
        />
      </AreaChart>
    </ResponsiveContainer>
  )
}
