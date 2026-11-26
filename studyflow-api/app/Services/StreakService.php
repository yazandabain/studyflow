<?php

namespace App\Services;

use App\Models\PomodoroSession;
use App\Models\User;
use Carbon\CarbonImmutable;

class StreakService
{
    public function summary(User $user): array
    {
        $tz = $user->timezone ?: 'UTC';
        $goal = (int) ($user->daily_pomodoro_goal ?? 0);

        $today = CarbonImmutable::now($tz)->toDateString();

        $perDay = $this->minutesPerLocalDay($user, $tz);

        $todayMinutes = $perDay[$today] ?? 0;
        $goalMet = $goal > 0 && $todayMinutes >= $goal;

        return [
            'current_streak' => $this->currentStreak($perDay, $today, $goal),
            'longest_streak' => $this->longestStreak($perDay, $goal),
            'today_minutes' => $todayMinutes,
            'goal_minutes' => $goal,
            'goal_met_today' => $goalMet,
        ];
    }

    private function minutesPerLocalDay(User $user, string $tz): array
    {
        $rows = PomodoroSession::query()
            ->where('user_id', $user->id)
            ->orderBy('started_at')
            ->get(['started_at', 'duration_minutes']);

        $bucket = [];
        foreach ($rows as $row) {
            $startedAt = $row->started_at;
            $localDate = $startedAt->copy()->setTimezone($tz)->toDateString();
            $bucket[$localDate] = ($bucket[$localDate] ?? 0) + (int) $row->duration_minutes;
        }

        return $bucket;
    }

    private function currentStreak(array $perDay, string $today, int $goal): int
    {
        if ($goal <= 0) {
            return 0;
        }

        $endDate = $this->isMet($perDay[$today] ?? 0, $goal)
            ? $today
            : CarbonImmutable::parse($today)->subDay()->toDateString();

        $cursor = CarbonImmutable::parse($endDate);
        $streak = 0;
        while ($this->isMet($perDay[$cursor->toDateString()] ?? 0, $goal)) {
            $streak++;
            $cursor = $cursor->subDay();
        }

        return $streak;
    }

    private function longestStreak(array $perDay, int $goal): int
    {
        if ($goal <= 0 || empty($perDay)) {
            return 0;
        }

        $successful = [];
        foreach ($perDay as $date => $minutes) {
            if ($this->isMet($minutes, $goal)) {
                $successful[] = $date;
            }
        }
        if (empty($successful)) {
            return 0;
        }
        sort($successful);

        $longest = 1;
        $running = 1;
        for ($i = 1; $i < count($successful); $i++) {
            $prev = CarbonImmutable::parse($successful[$i - 1]);
            $curr = CarbonImmutable::parse($successful[$i]);
            if ($prev->addDay()->toDateString() === $curr->toDateString()) {
                $running++;
                $longest = max($longest, $running);
            } else {
                $running = 1;
            }
        }

        return $longest;
    }

    private function isMet(int $minutes, int $goal): bool
    {
        return $goal > 0 && $minutes >= $goal;
    }
}
