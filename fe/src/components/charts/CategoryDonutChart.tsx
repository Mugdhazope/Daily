import { useMantineColorScheme } from '@mantine/core'
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts'
import type { CategorySpend } from '../../types'

interface CategoryDonutChartProps {
  data: CategorySpend[]
  height?: number
}

export function CategoryDonutChart({ data, height = 180 }: CategoryDonutChartProps) {
  const { colorScheme } = useMantineColorScheme()
  const grid = colorScheme === 'dark' ? 'rgba(255,255,255,0.12)' : 'rgba(99,91,255,0.12)'
  const outer = height > 160 ? 72 : 58
  const inner = height > 160 ? 48 : 38

  return (
    <ResponsiveContainer width="100%" height={height}>
      <PieChart>
        <Pie
          data={data}
          dataKey="amount"
          nameKey="name"
          innerRadius={inner}
          outerRadius={outer}
          paddingAngle={2}
          stroke="none"
          animationDuration={600}
        >
          {data.map((entry) => (
            <Cell key={entry.categoryId} fill={entry.color} />
          ))}
        </Pie>
        <Tooltip
          formatter={(value, name) => [`₹${Number(value).toLocaleString('en-IN')}`, String(name)]}
          contentStyle={{
            borderRadius: 14,
            border: `1px solid ${grid}`,
            background: colorScheme === 'dark' ? 'rgba(20,22,37,0.92)' : 'rgba(255,255,255,0.95)',
            backdropFilter: 'blur(12px)',
            fontSize: 12,
            boxShadow: '0 12px 32px rgba(0,0,0,0.25)',
          }}
        />
      </PieChart>
    </ResponsiveContainer>
  )
}
