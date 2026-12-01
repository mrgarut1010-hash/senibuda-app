"use client";

import React from "react";
import { COLORS, RADIUS, SHADOW, FONT, SPACING, ANIMATION } from "./design";

// ===== BUTTON =====
export type ButtonVariant = "primary" | "secondary" | "success" | "danger" | "ghost";

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  icon?: string;
  children: React.ReactNode;
}

const VARIANT_STYLES: Record<ButtonVariant, React.CSSProperties> = {
  primary: {
    background: `linear-gradient(135deg, ${COLORS.amber} 0%, #ff9500 100%)`,
    color: "#08041a",
    border: 0,
    fontWeight: 800,
    boxShadow: `0 4px 16px ${COLORS.amber}50`,
  },
  secondary: {
    background: COLORS.strip,
    color: COLORS.ink,
    border: `1px solid ${COLORS.line2}`,
    fontWeight: 700,
  },
  success: {
    background: `linear-gradient(135deg, ${COLORS.green} 0%, ${COLORS.lime} 100%)`,
    color: "#042b1c",
    border: 0,
    fontWeight: 800,
    boxShadow: `0 4px 16px ${COLORS.green}50`,
  },
  danger: {
    background: `linear-gradient(135deg, ${COLORS.red} 0%, #ff3b5c 100%)`,
    color: "#fff",
    border: 0,
    fontWeight: 800,
    boxShadow: `0 4px 16px ${COLORS.red}50`,
  },
  ghost: {
    background: "transparent",
    color: COLORS.mute,
    border: `1px solid ${COLORS.line}`,
    fontWeight: 600,
  },
};

export function Button({ variant = "secondary", icon, children, style, ...rest }: ButtonProps) {
  return (
    <button
      {...rest}
      style={{
        ...VARIANT_STYLES[variant],
        padding: "10px 18px",
        borderRadius: RADIUS.md,
        fontSize: 13,
        fontFamily: FONT.family,
        cursor: rest.disabled ? "not-allowed" : "pointer",
        opacity: rest.disabled ? 0.5 : 1,
        display: "inline-flex",
        alignItems: "center",
        gap: 8,
        transition: `all ${ANIMATION.normal}`,
        ...style,
      }}
      onMouseEnter={(e) => {
        if (!rest.disabled) {
          (e.currentTarget as HTMLButtonElement).style.transform = "translateY(-2px)";
        }
      }}
      onMouseLeave={(e) => {
        (e.currentTarget as HTMLButtonElement).style.transform = "translateY(0)";
      }}
    >
      {icon && <span style={{ fontSize: 16, fontFamily: FONT.emoji }}>{icon}</span>}
      {children}
    </button>
  );
}

// ===== CARD =====
interface CardProps {
  children: React.ReactNode;
  title?: string;
  subtitle?: string;
  icon?: string;
  accentColor?: string;
  style?: React.CSSProperties;
}

export function Card({ children, title, subtitle, icon, accentColor = COLORS.violet, style }: CardProps) {
  return (
    <div
      style={{
        background: `linear-gradient(135deg, ${COLORS.desk} 0%, ${COLORS.strip} 100%)`,
        border: `1px solid ${COLORS.line}`,
        borderRadius: RADIUS.lg,
        padding: SPACING.xl,
        boxShadow: `${SHADOW.sm}, ${SHADOW.inner}`,
        backdropFilter: "blur(10px)",
        ...style,
      }}
    >
      {(title || icon) && (
        <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 16 }}>
          {icon && <span style={{ fontSize: 26, fontFamily: FONT.emoji }}>{icon}</span>}
          <div style={{ flex: 1 }}>
            {title && <div style={{ fontSize: 15, fontWeight: 800, color: accentColor, letterSpacing: "-0.01em" }}>{title}</div>}
            {subtitle && <div style={{ fontSize: 12, color: COLORS.dim, marginTop: 3, lineHeight: 1.4 }}>{subtitle}</div>}
          </div>
        </div>
      )}
      {children}
    </div>
  );
}

// ===== STAT CARD (dengan watermark Opsi C) =====
interface StatCardProps {
  label: string;
  value: string | number;
  subtitle?: string;
  icon?: string;
  color?: string;
  trend?: "up" | "down" | "neutral";
}

export function StatCard({ label, value, subtitle, icon, color = COLORS.ink, trend = "neutral" }: StatCardProps) {
  return (
    <div
      style={{
        background: `linear-gradient(135deg, ${COLORS.desk} 0%, ${COLORS.strip} 100%)`,
        border: `1px solid ${COLORS.line}`,
        borderRadius: RADIUS.lg,
        padding: `${SPACING.lg}px ${SPACING.xl}px`,
        boxShadow: `${SHADOW.sm}, ${SHADOW.inner}`,
        transition: `all ${ANIMATION.normal}`,
        position: "relative",
        overflow: "hidden",
        backdropFilter: "blur(10px)",
      }}
      onMouseEnter={(e) => {
        (e.currentTarget as HTMLDivElement).style.transform = "translateY(-4px)";
        (e.currentTarget as HTMLDivElement).style.boxShadow = SHADOW.lg;
        (e.currentTarget as HTMLDivElement).style.borderColor = color;
      }}
      onMouseLeave={(e) => {
        (e.currentTarget as HTMLDivElement).style.transform = "translateY(0)";
        (e.currentTarget as HTMLDivElement).style.boxShadow = `${SHADOW.sm}, ${SHADOW.inner}`;
        (e.currentTarget as HTMLDivElement).style.borderColor = COLORS.line;
      }}
    >
      {/* WATERMARK - Opsi C: posisi rapi, ikon utuh */}
      <div style={{
        position: "absolute",
        top: 10,
        right: 14,
        fontSize: 64,
        opacity: 0.15,
        fontFamily: FONT.emoji,
        pointerEvents: "none",
        userSelect: "none",
        lineHeight: 1,
      }}>
        {icon}
      </div>

      <div style={{
        fontSize: 11,
        color: COLORS.dim,
        fontWeight: 700,
        letterSpacing: "0.08em",
        marginBottom: 10,
        textTransform: "uppercase",
      }}>
        {label}
      </div>
      <div style={{
        fontSize: 36,
        fontWeight: 900,
        color,
        lineHeight: 1,
        marginBottom: 8,
        letterSpacing: "-0.02em",
        fontFamily: FONT.family,
      }}>
        {value}
      </div>
      {subtitle && (
        <div style={{
          fontSize: 11,
          color: COLORS.mute,
          display: "flex",
          alignItems: "center",
          gap: 5,
          lineHeight: 1.4,
        }}>
          {trend === "up" && <span style={{ color: COLORS.green, fontSize: 10 }}>▲</span>}
          {trend === "down" && <span style={{ color: COLORS.red, fontSize: 10 }}>▼</span>}
          {subtitle}
        </div>
      )}
    </div>
  );
}

// ===== BADGE =====
interface BadgeProps {
  children: React.ReactNode;
  color?: string;
  variant?: "solid" | "outline";
}

export function Badge({ children, color = COLORS.amber, variant = "solid" }: BadgeProps) {
  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 4,
        padding: "4px 10px",
        borderRadius: RADIUS.pill,
        fontSize: 11,
        fontWeight: 800,
        background: variant === "solid" ? color : "transparent",
        color: variant === "solid" ? "#08041a" : color,
        border: variant === "outline" ? `1px solid ${color}` : 0,
      }}
    >
      {children}
    </span>
  );
}

// ===== SECTION HEADER =====
export function SectionHeader({ icon, title, subtitle }: { icon?: string; title: string; subtitle?: string }) {
  return (
    <div style={{ marginBottom: SPACING.xl }}>
      <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 6 }}>
        {icon && <span style={{ fontSize: 24, fontFamily: FONT.emoji }}>{icon}</span>}
        <h2 style={{
          margin: 0,
          fontSize: 20,
          fontWeight: 900,
          color: COLORS.ink,
          letterSpacing: "-0.02em",
        }}>{title}</h2>
      </div>
      {subtitle && <p style={{ margin: 0, fontSize: 13, color: COLORS.dim, lineHeight: 1.5 }}>{subtitle}</p>}
    </div>
  );
}

// ===== PAGE WRAPPER =====
export function PageWrapper({ children, background }: { children: React.ReactNode; background?: string }) {
  return (
    <div
      style={{
        minHeight: "100vh",
        color: COLORS.ink,
        fontFamily: FONT.family,
        background: background || `radial-gradient(1200px 600px at 0% 0%, rgba(167,139,250,.18), transparent 50%), radial-gradient(900px 500px at 100% 0%, rgba(56,189,248,.12), transparent 50%), radial-gradient(700px 400px at 50% 100%, rgba(244,114,182,.08), transparent 50%), ${COLORS.stage}`,
        padding: `${SPACING.xl}px ${SPACING.xxl}px`,
      }}
    >
      {children}
    </div>
  );
}

// ===== PAGE HEADER =====
export function PageHeader({ icon, title, subtitle, children }: { icon?: string; title: string; subtitle?: string; children?: React.ReactNode }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 16, marginBottom: SPACING.xxl, flexWrap: "wrap" }}>
      <div style={{ flex: 1, minWidth: 200 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          {icon && <span style={{ fontSize: 36, fontFamily: FONT.emoji }}>{icon}</span>}
          <h1 style={{
            margin: 0,
            fontSize: 32,
            fontWeight: 900,
            color: COLORS.violet,
            letterSpacing: "-0.03em",
            lineHeight: 1.1,
          }}>{title}</h1>
        </div>
        {subtitle && <p style={{ margin: "8px 0 0 0", fontSize: 14, color: COLORS.dim, lineHeight: 1.5 }}>{subtitle}</p>}
      </div>
      {children && <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>{children}</div>}
    </div>
  );
}
