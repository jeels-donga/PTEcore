"use client";

import React from "react";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
} from "recharts";

interface ScorePoint {
  label: string;
  score: number;
  testTitle: string;
  dateLabel: string;
}

interface RadarPoint {
  skill: string;
  score: number;
  fullMark: number;
}

export function OverallScoreProgressChart({ data }: { data: ScorePoint[] }) {
  if (data.length === 0) {
    return (
      <div className="flex h-[200px] items-center justify-center rounded-2xl border border-dashed border-[#e2e8f0] bg-white text-sm text-[#94a3b8]">
        Complete a practice or mock test to plot your score trend.
      </div>
    );
  }

  return (
    <div className="h-[210px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart
          data={data}
          margin={{ top: 14, right: 16, left: -24, bottom: 4 }}
        >
          <CartesianGrid
            stroke="#f1f5f9"
            strokeWidth={1.5}
            strokeDasharray="4 4"
            vertical={false}
          />
          <XAxis
            dataKey="label"
            axisLine={{ stroke: "#e2e8f0", strokeDasharray: "4 4" }}
            tickLine={false}
            tick={{ fill: "#8a8c9e", fontSize: 12, fontWeight: 500 }}
            dy={8}
          />
          <YAxis
            domain={[0, 90]}
            ticks={[0, 30, 60, 90]}
            axisLine={{ stroke: "#e2e8f0", strokeDasharray: "4 4" }}
            tickLine={false}
            tick={{ fill: "#8a8c9e", fontSize: 12, fontWeight: 500 }}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: "#ffffff",
              borderRadius: "12px",
              border: "1px solid #e2e8f0",
              boxShadow: "0 10px 25px rgba(15,23,42,0.08)",
              fontSize: "12px",
            }}
            formatter={(value) => [`${value ?? 0} / 90`, "Overall Score"]}
            labelFormatter={(_, payload) => {
              const p = payload?.[0]?.payload as ScorePoint | undefined;
              return p ? `${p.testTitle} (${p.dateLabel})` : "";
            }}
          />
          <Line
            type="linear"
            dataKey="score"
            stroke="#181b3a"
            strokeWidth={4}
            strokeLinecap="round"
            dot={{ r: 5, fill: "#181b3a", strokeWidth: 0 }}
            activeDot={{ r: 7, fill: "#6366f1", stroke: "#ffffff", strokeWidth: 2 }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

export function SkillsGainedRadarChart({ data }: { data: RadarPoint[] }) {
  return (
    <div className="h-[220px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <RadarChart
          cx="50%"
          cy="50%"
          outerRadius="52%"
          margin={{ top: 10, right: 28, bottom: 10, left: 28 }}
          data={data}
        >
          <PolarGrid gridType="polygon" stroke="#e2e8f0" />
          <PolarAngleAxis
            dataKey="skill"
            tick={{ fill: "#64748b", fontSize: 11, fontWeight: 600 }}
          />
          <PolarRadiusAxis
            domain={[0, 90]}
            tick={false}
            axisLine={false}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: "#ffffff",
              borderRadius: "12px",
              border: "1px solid #e2e8f0",
              boxShadow: "0 10px 25px rgba(15,23,42,0.08)",
              fontSize: "12px",
            }}
            formatter={(value) => [`${value ?? 0} / 90`, "Average"]}
          />
          <Radar
            name="Skills"
            dataKey="score"
            stroke="#6366f1"
            strokeWidth={2}
            fill="rgba(99, 102, 241, 0.78)"
            fillOpacity={0.85}
          />
        </RadarChart>
      </ResponsiveContainer>
    </div>
  );
}
