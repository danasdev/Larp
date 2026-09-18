"use client";

import {
  Bar,
  BarChart,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

const AXIS = { fill: "#6b6b75", fontSize: 11, fontFamily: "var(--font-mono)" };

const TOOLTIP_STYLE = {
  backgroundColor: "#16161a",
  border: "1px solid #34343d",
  borderRadius: 10,
  fontSize: 12,
  color: "#f4f4f5",
};

export type ModuleSeries = {
  code: string;
  title: string;
  concluido: number;
  emAndamento: number;
};

/** Distribuição de participantes por módulo (concluído × em andamento). */
export function ModuleProgressChart({ data }: { data: ModuleSeries[] }) {
  if (data.length === 0) {
    return <p className="py-12 text-center text-sm text-ink-dim">Nenhum módulo publicado.</p>;
  }

  return (
    <ResponsiveContainer width="100%" height={260}>
      <BarChart data={data} margin={{ top: 8, right: 8, left: -22, bottom: 0 }}>
        <XAxis dataKey="code" tick={AXIS} axisLine={false} tickLine={false} />
        <YAxis tick={AXIS} axisLine={false} tickLine={false} allowDecimals={false} />
        <Tooltip
          contentStyle={TOOLTIP_STYLE}
          cursor={{ fill: "rgba(245,179,1,0.06)" }}
          labelFormatter={(code) =>
            data.find((entry) => entry.code === code)?.title ?? String(code)
          }
        />
        <Bar dataKey="emAndamento" name="Em andamento" stackId="a" fill="#4ea8de" radius={[0, 0, 0, 0]} />
        <Bar dataKey="concluido" name="Concluído" stackId="a" fill="#f5b301" radius={[4, 4, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}

export type StatusSlice = { name: string; value: number; color: string };

/** Distribuição dos participantes por status no processo seletivo. */
export function StatusChart({ data }: { data: StatusSlice[] }) {
  const total = data.reduce((sum, slice) => sum + slice.value, 0);

  if (total === 0) {
    return <p className="py-12 text-center text-sm text-ink-dim">Nenhum participante ainda.</p>;
  }

  return (
    <ResponsiveContainer width="100%" height={260}>
      <PieChart>
        <Pie
          data={data.filter((slice) => slice.value > 0)}
          dataKey="value"
          nameKey="name"
          innerRadius={62}
          outerRadius={96}
          paddingAngle={2}
          stroke="none"
        >
          {data
            .filter((slice) => slice.value > 0)
            .map((slice) => (
              <Cell key={slice.name} fill={slice.color} />
            ))}
        </Pie>
        <Tooltip contentStyle={TOOLTIP_STYLE} />
      </PieChart>
    </ResponsiveContainer>
  );
}
