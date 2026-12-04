"use client"

import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from "recharts"

export default function DonutChart({ data }: { data: { name: string; value: number; color: string }[] }) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <PieChart>
        <Pie data={data} cx="50%" cy="50%" innerRadius={55} outerRadius={80} paddingAngle={4} dataKey="value" isAnimationActive={false}>
          {data.map((entry, index) => (
            <Cell key={`cell-${index}`} fill={entry.color} />
          ))}
        </Pie>
        <Tooltip
          formatter={(value: any, name: any) => [`${value} Pelanggan`, name]}
          contentStyle={{ borderRadius: '12px', backgroundColor: '#0f172a', color: '#ffffff', border: 'none', fontSize: '12px', fontWeight: 'bold' }}
        />
      </PieChart>
    </ResponsiveContainer>
  )
}
