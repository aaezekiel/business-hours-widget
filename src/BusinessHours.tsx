import { useState, useEffect, useRef } from 'react'

export interface DaySchedule {
  open?: string
  close?: string
  closed?: boolean
}

export interface BusinessHoursSchedule {
  monday: DaySchedule
  tuesday: DaySchedule
  wednesday: DaySchedule
  thursday: DaySchedule
  friday: DaySchedule
  saturday: DaySchedule
  sunday: DaySchedule
}

export interface BusinessHoursProps {
  name: string
  timezone: string
  schedule: BusinessHoursSchedule
}

const DAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'] as const
const DAY_LABELS: Record<string, string> = {
  sunday: 'Sun', monday: 'Mon', tuesday: 'Tue', wednesday: 'Wed',
  thursday: 'Thu', friday: 'Fri', saturday: 'Sat',
}

function getZoneTime(date: Date, timezone: string) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: timezone,
    hour: 'numeric',
    minute: 'numeric',
    second: 'numeric',
    weekday: 'long',
    hour12: false,
  }).formatToParts(date)

  const get = (type: string) => parts.find(p => p.type === type)?.value ?? '0'
  return {
    day: get('weekday').toLowerCase() as keyof BusinessHoursSchedule,
    h: parseInt(get('hour')),
    m: parseInt(get('minute')),
    s: parseInt(get('second')),
  }
}

function parseMinutes(t: string) {
  const [h, m] = t.split(':').map(Number)
  return h * 60 + m
}

function fmt12(t: string) {
  const [h, m] = t.split(':').map(Number)
  const period = h >= 12 ? 'PM' : 'AM'
  const hour = h % 12 || 12
  return `${hour}:${String(m).padStart(2, '0')} ${period}`
}

function handCoords(deg: number, length: number) {
  const rad = (deg - 90) * (Math.PI / 180)
  return { x: 40 + length * Math.cos(rad), y: 40 + length * Math.sin(rad) }
}

function AnalogClock({ timezone }: { timezone: string }) {
  const [now, setNow] = useState(new Date())

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000)
    return () => clearInterval(id)
  }, [])

  const { h, m, s } = getZoneTime(now, timezone)
  const hourDeg = (h % 12) * 30 + m * 0.5
  const minDeg = m * 6
  const secDeg = s * 6

  const hourTip = handCoords(hourDeg, 20)
  const minTip = handCoords(minDeg, 28)
  const secTip = handCoords(secDeg, 30)

  return (
    <svg width="80" height="80" viewBox="0 0 80 80" aria-hidden="true">
      <circle cx="40" cy="40" r="38" fill="none" stroke="rgba(255,255,255,0.07)" strokeWidth="1" />
      {Array.from({ length: 12 }, (_, i) => {
        const a = (i * 30 - 90) * (Math.PI / 180)
        const major = i % 3 === 0
        const r1 = major ? 31 : 33
        return (
          <line
            key={i}
            x1={40 + r1 * Math.cos(a)} y1={40 + r1 * Math.sin(a)}
            x2={40 + 37 * Math.cos(a)} y2={40 + 37 * Math.sin(a)}
            stroke={major ? 'rgba(255,255,255,0.35)' : 'rgba(255,255,255,0.12)'}
            strokeWidth={major ? 1.5 : 1}
          />
        )
      })}
      <line x1="40" y1="40" x2={hourTip.x} y2={hourTip.y}
        stroke="rgba(255,255,255,0.9)" strokeWidth="2.5" strokeLinecap="round" />
      <line x1="40" y1="40" x2={minTip.x} y2={minTip.y}
        stroke="rgba(255,255,255,0.9)" strokeWidth="1.5" strokeLinecap="round" />
      <line x1="40" y1="40" x2={secTip.x} y2={secTip.y}
        stroke="#f59e0b" strokeWidth="1" strokeLinecap="round" />
      <circle cx="40" cy="40" r="2.5" fill="rgba(255,255,255,0.9)" />
    </svg>
  )
}

export function BusinessHours({ name, timezone, schedule }: BusinessHoursProps) {
  const [now, setNow] = useState(new Date())
  const [expanded, setExpanded] = useState(false)
  const scheduleRef = useRef<HTMLDivElement>(null)
  const [scheduleHeight, setScheduleHeight] = useState(0)

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 60_000)
    return () => clearInterval(id)
  }, [])

  useEffect(() => {
    if (scheduleRef.current) {
      setScheduleHeight(scheduleRef.current.scrollHeight)
    }
  }, [schedule])

  const { day, h, m } = getZoneTime(now, timezone)
  const today = schedule[day]
  const current = h * 60 + m
  const isOpen = !today?.closed && !!today?.open && !!today?.close
    && current >= parseMinutes(today.open!) && current < parseMinutes(today.close!)

  const statusColor = isOpen ? '#22c55e' : '#ef4444'
  const statusBg = isOpen ? 'rgba(34,197,94,0.12)' : 'rgba(239,68,68,0.12)'
  const statusText = isOpen ? '#4ade80' : '#f87171'

  return (
    <div style={{
      background: '#1a1a1a',
      borderRadius: '16px',
      padding: '20px',
      width: '280px',
      fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", "Helvetica Neue", sans-serif',
      color: '#fff',
      boxSizing: 'border-box',
    }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
        <span style={{ fontSize: '14px', fontWeight: 500, color: 'rgba(255,255,255,0.9)' }}>
          {name}
        </span>
        <span style={{
          display: 'inline-flex', alignItems: 'center', gap: '5px',
          fontSize: '12px', fontWeight: 500,
          color: statusText, background: statusBg,
          padding: '3px 9px', borderRadius: '9999px',
        }}>
          <span style={{ width: 6, height: 6, borderRadius: '50%', background: statusColor, flexShrink: 0 }} />
          {isOpen ? 'Open' : 'Closed'}
        </span>
      </div>

      <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '12px' }}>
        <AnalogClock timezone={timezone} />
      </div>

      <p style={{ textAlign: 'center', fontSize: '12px', color: 'rgba(255,255,255,0.35)', margin: '0 0 14px' }}>
        {today?.closed || !today?.open
          ? 'Closed today'
          : `Today: ${fmt12(today.open!)} – ${fmt12(today.close!)}`}
      </p>

      <button
        onClick={() => setExpanded(e => !e)}
        aria-expanded={expanded}
        style={{
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          gap: '4px', width: '100%', background: 'none', border: 'none',
          color: 'rgba(255,255,255,0.35)', fontSize: '12px',
          cursor: 'pointer', padding: '4px 0',
        }}
      >
        {expanded ? 'Hide schedule' : 'View schedule'}
        <svg
          width="12" height="12" viewBox="0 0 24 24" fill="none"
          stroke="currentColor" strokeWidth="2" strokeLinecap="round"
          style={{ transform: expanded ? 'rotate(180deg)' : 'none', transition: 'transform 200ms ease' }}
          aria-hidden="true"
        >
          <polyline points="6 9 12 15 18 9" />
        </svg>
      </button>

      <div style={{
        overflow: 'hidden',
        maxHeight: expanded ? scheduleHeight : 0,
        opacity: expanded ? 1 : 0,
        transition: 'max-height 220ms ease, opacity 180ms ease',
      }}>
        <div ref={scheduleRef}>
          <div style={{ borderTop: '1px solid rgba(255,255,255,0.06)', marginTop: '12px', paddingTop: '12px' }}>
            {DAYS.map(d => {
              const s = schedule[d]
              const isToday = d === day
              return (
                <div key={d} style={{
                  display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                  padding: '4px 0',
                  color: isToday ? 'rgba(255,255,255,0.9)' : 'rgba(255,255,255,0.38)',
                }}>
                  <span style={{ fontSize: '12px', fontWeight: isToday ? 500 : 400 }}>
                    {DAY_LABELS[d]}
                  </span>
                  <span style={{ fontSize: '12px' }}>
                    {s?.closed || !s?.open ? 'Closed' : `${fmt12(s.open!)} – ${fmt12(s.close!)}`}
                  </span>
                </div>
              )
            })}
          </div>
        </div>
      </div>
    </div>
  )
}
