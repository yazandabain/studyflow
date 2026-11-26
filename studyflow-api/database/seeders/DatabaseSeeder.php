<?php

namespace Database\Seeders;

use App\Models\PomodoroSession;
use App\Models\StudySession;
use App\Models\Subject;
use App\Models\Subtask;
use App\Models\Tag;
use App\Models\Task;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        if (! app()->environment('local')) {
            throw new \RuntimeException('The demo seeder is available only when APP_ENV=local.');
        }

        $email = 'demo@example.test';
        if (User::where('email', $email)->exists()) {
            $this->command?->info('The demo account already exists.');

            return;
        }

        $password = Str::random(24);
        DB::transaction(fn () => $this->seedDemo($email, $password));
        $this->command?->info("Demo sign-in: {$email}");
        $this->command?->info("Demo password: {$password}");
    }

    private function seedDemo(string $email, string $password): void
    {
        $demo = User::create([
            'name'                 => 'Alex Morgan',
            'email'                => $email,
            'password'             => $password,
            'role'                 => 'user',
            'daily_pomodoro_goal'  => 120,
            'timezone'             => 'UTC',
        ]);

        $tagExam       = Tag::create(['user_id' => $demo->id, 'name' => 'Exam Prep',  'created_at' => now()]);
        $tagAssignment = Tag::create(['user_id' => $demo->id, 'name' => 'Assignment', 'created_at' => now()]);
        $tagLab        = Tag::create(['user_id' => $demo->id, 'name' => 'Lab',        'created_at' => now()]);
        $tagReading    = Tag::create(['user_id' => $demo->id, 'name' => 'Reading',    'created_at' => now()]);

        $webDev = Subject::create(['user_id' => $demo->id, 'name' => 'Web Development',           'color' => '#2563EB']);
        $db     = Subject::create(['user_id' => $demo->id, 'name' => 'Databases',                 'color' => '#16A34A']);
        $nets   = Subject::create(['user_id' => $demo->id, 'name' => 'Computer Networks',         'color' => '#DC2626']);
        $algo   = Subject::create(['user_id' => $demo->id, 'name' => 'Algorithms & Data Structures', 'color' => '#7C3AED']);
        $math   = Subject::create(['user_id' => $demo->id, 'name' => 'Mathematics',               'color' => '#D97706']);

        $now = Carbon::now();

        $apiTask = Task::create([
            'user_id'     => $demo->id,
            'subject_id'  => $webDev->id,
            'title'       => 'Build REST API for final project',
            'description' => 'Implement all remaining endpoints: auth, tasks, subjects, and pomodoro. Make sure Sanctum token auth is wired up and policies are in place.',
            'priority'    => 1,
            'due_date'    => $now->copy()->endOfDay(),
            'completed'   => false,
        ]);
        $apiTask->tags()->attach([$tagAssignment->id]);
        Subtask::create(['task_id' => $apiTask->id, 'title' => 'Set up Sanctum middleware',      'completed' => true]);
        Subtask::create(['task_id' => $apiTask->id, 'title' => 'Implement task CRUD endpoints',  'completed' => true]);
        Subtask::create(['task_id' => $apiTask->id, 'title' => 'Write API documentation',        'completed' => false]);
        Subtask::create(['task_id' => $apiTask->id, 'title' => 'Add request validation',         'completed' => false]);

        $unitTests = Task::create([
            'user_id'    => $demo->id,
            'subject_id' => $webDev->id,
            'title'      => 'Write unit tests for auth module',
            'priority'   => 2,
            'due_date'   => $now->copy()->addDays(2)->endOfDay(),
            'completed'  => false,
        ]);
        $unitTests->tags()->attach([$tagAssignment->id]);

        $deploy = Task::create([
            'user_id'    => $demo->id,
            'subject_id' => $webDev->id,
            'title'      => 'Deploy application to production server',
            'priority'   => 1,
            'due_date'   => $now->copy()->addDays(5)->endOfDay(),
            'completed'  => false,
        ]);

        Task::create([
            'user_id'    => $demo->id,
            'subject_id' => $webDev->id,
            'title'      => 'Fix responsive layout bugs on mobile',
            'priority'   => 3,
            'due_date'   => $now->copy()->subDays(3)->endOfDay(),
            'completed'  => true,
        ]);

        $dbMidterm = Task::create([
            'user_id'     => $demo->id,
            'subject_id'  => $db->id,
            'title'       => 'Study for Database Systems midterm',
            'description' => 'Cover: normalization (1NF–BCNF), transactions, ACID properties, indexing strategies, and query optimization.',
            'priority'    => 1,
            'due_date'    => $now->copy()->addDays(1)->endOfDay(),
            'completed'   => false,
        ]);
        $dbMidterm->tags()->attach([$tagExam->id]);
        Subtask::create(['task_id' => $dbMidterm->id, 'title' => 'Review normalization forms',       'completed' => true]);
        Subtask::create(['task_id' => $dbMidterm->id, 'title' => 'Practice transaction problems',    'completed' => true]);
        Subtask::create(['task_id' => $dbMidterm->id, 'title' => 'Study indexing & query plans',     'completed' => false]);
        Subtask::create(['task_id' => $dbMidterm->id, 'title' => 'Do past exam papers',              'completed' => false]);

        $erDiagram = Task::create([
            'user_id'    => $demo->id,
            'subject_id' => $db->id,
            'title'      => 'Complete ER diagram assignment',
            'priority'   => 2,
            'due_date'   => $now->copy()->addDays(3)->endOfDay(),
            'completed'  => false,
        ]);
        $erDiagram->tags()->attach([$tagAssignment->id]);
        Subtask::create(['task_id' => $erDiagram->id, 'title' => 'Draft initial entity list',   'completed' => true]);
        Subtask::create(['task_id' => $erDiagram->id, 'title' => 'Define relationships',         'completed' => false]);
        Subtask::create(['task_id' => $erDiagram->id, 'title' => 'Convert to relational schema', 'completed' => false]);

        $sqlLab = Task::create([
            'user_id'    => $demo->id,
            'subject_id' => $db->id,
            'title'      => 'Optimize slow queries — lab exercise',
            'priority'   => 2,
            'due_date'   => $now->copy()->addDays(4)->endOfDay(),
            'completed'  => false,
        ]);
        $sqlLab->tags()->attach([$tagLab->id]);

        $wireshark = Task::create([
            'user_id'    => $demo->id,
            'subject_id' => $nets->id,
            'title'      => 'Wireshark packet analysis lab',
            'priority'   => 2,
            'due_date'   => $now->copy()->addDays(2)->endOfDay(),
            'completed'  => false,
        ]);
        $wireshark->tags()->attach([$tagLab->id]);

        $tcpReading = Task::create([
            'user_id'    => $demo->id,
            'subject_id' => $nets->id,
            'title'      => 'Read chapters 7–9: TCP/IP & Routing',
            'priority'   => 3,
            'due_date'   => $now->copy()->addDays(7)->endOfDay(),
            'completed'  => false,
        ]);
        $tcpReading->tags()->attach([$tagReading->id]);

        $graphTask = Task::create([
            'user_id'     => $demo->id,
            'subject_id'  => $algo->id,
            'title'       => 'Implement graph traversal (BFS & DFS)',
            'description' => 'Implement both BFS and DFS from scratch. Include cycle detection and topological sort.',
            'priority'    => 1,
            'due_date'    => $now->copy()->addDays(1)->endOfDay(),
            'completed'   => false,
        ]);
        $graphTask->tags()->attach([$tagAssignment->id]);
        Subtask::create(['task_id' => $graphTask->id, 'title' => 'Implement BFS with queue',         'completed' => true]);
        Subtask::create(['task_id' => $graphTask->id, 'title' => 'Implement DFS with recursion',     'completed' => false]);
        Subtask::create(['task_id' => $graphTask->id, 'title' => 'Add cycle detection',              'completed' => false]);
        Subtask::create(['task_id' => $graphTask->id, 'title' => 'Write test cases',                 'completed' => false]);

        Task::create([
            'user_id'    => $demo->id,
            'subject_id' => $algo->id,
            'title'      => 'Solve 10 LeetCode problems on dynamic programming',
            'priority'   => 2,
            'due_date'   => $now->copy()->subDays(2)->endOfDay(),
            'completed'  => true,
        ]);

        $sortReview = Task::create([
            'user_id'    => $demo->id,
            'subject_id' => $algo->id,
            'title'      => 'Review sorting algorithms before exam',
            'priority'   => 3,
            'due_date'   => $now->copy()->addDays(6)->endOfDay(),
            'completed'  => false,
        ]);
        $sortReview->tags()->attach([$tagExam->id, $tagReading->id]);

        $calcExam = Task::create([
            'user_id'     => $demo->id,
            'subject_id'  => $math->id,
            'title'       => 'Study for Calculus II exam',
            'description' => 'Topics: integration techniques, sequences & series, polar coordinates.',
            'priority'    => 1,
            'due_date'    => $now->copy()->addDays(6)->endOfDay(),
            'completed'   => false,
        ]);
        $calcExam->tags()->attach([$tagExam->id]);

        $intWorksheet = Task::create([
            'user_id'    => $demo->id,
            'subject_id' => $math->id,
            'title'      => 'Complete integration worksheet',
            'priority'   => 2,
            'due_date'   => $now->copy()->addDays(3)->endOfDay(),
            'completed'  => false,
        ]);
        $intWorksheet->tags()->attach([$tagAssignment->id]);

        Task::create([
            'user_id'    => $demo->id,
            'subject_id' => null,
            'title'      => 'Email supervisor about final project deadline',
            'priority'   => 2,
            'completed'  => false,
        ]);

        Task::create([
            'user_id'    => $demo->id,
            'subject_id' => null,
            'title'      => 'Print and sign lab attendance sheet',
            'priority'   => 3,
            'completed'  => false,
        ]);

        Task::create([
            'user_id'    => $demo->id,
            'subject_id' => null,
            'title'      => 'Book study room for group session',
            'priority'   => 3,
            'completed'  => false,
        ]);

        $weekStart = $now->copy()->startOfWeek(Carbon::MONDAY);

        $this->studySession($demo->id, $apiTask->id,    $weekStart->copy()->addDays(0)->setTime(9, 0),  $weekStart->copy()->addDays(0)->setTime(11, 0), true);
        $this->studySession($demo->id, $dbMidterm->id,  $weekStart->copy()->addDays(0)->setTime(14, 0), $weekStart->copy()->addDays(0)->setTime(15, 30), true);
        $this->studySession($demo->id, $graphTask->id,  $weekStart->copy()->addDays(1)->setTime(10, 0), $weekStart->copy()->addDays(1)->setTime(11, 30), true);
        $this->studySession($demo->id, $wireshark->id,  $weekStart->copy()->addDays(1)->setTime(14, 0), $weekStart->copy()->addDays(1)->setTime(16, 0), false);
        $this->studySession($demo->id, $apiTask->id,    $weekStart->copy()->addDays(2)->setTime(9, 0),  $weekStart->copy()->addDays(2)->setTime(10, 30), false);
        $this->studySession($demo->id, $erDiagram->id,  $weekStart->copy()->addDays(2)->setTime(13, 0), $weekStart->copy()->addDays(2)->setTime(15, 0), false);
        $this->studySession($demo->id, $calcExam->id,   $weekStart->copy()->addDays(3)->setTime(9, 0),  $weekStart->copy()->addDays(3)->setTime(10, 0), false);
        $this->studySession($demo->id, $unitTests->id,  $weekStart->copy()->addDays(4)->setTime(14, 0), $weekStart->copy()->addDays(4)->setTime(16, 0), false);
        $this->studySession($demo->id, $sqlLab->id,     $weekStart->copy()->addDays(4)->setTime(10, 0), $weekStart->copy()->addDays(4)->setTime(11, 30), false);

        $pomodoroTasks = [$apiTask, $dbMidterm, $graphTask, $calcExam, $erDiagram, $wireshark];

        foreach (range(5, 1) as $daysAgo) {
            $base = $now->copy()->subDays($daysAgo)->setTime(9, 0);
            $count = $daysAgo === 1 ? 5 : ($daysAgo === 2 ? 4 : 3);
            for ($i = 0; $i < $count; $i++) {
                $task = $pomodoroTasks[$i % count($pomodoroTasks)];
                $start = $base->copy()->addMinutes($i * 30);
                PomodoroSession::create([
                    'user_id'          => $demo->id,
                    'task_id'          => $task->id,
                    'duration_minutes' => 25,
                    'started_at'       => $start,
                    'ended_at'         => $start->copy()->addMinutes(25),
                    'created_at'       => $start->copy()->addMinutes(25),
                ]);
            }
        }

        $todayBase = $now->copy()->setTime(8, 0);
        foreach (range(0, 1) as $i) {
            $task = $pomodoroTasks[$i % count($pomodoroTasks)];
            $start = $todayBase->copy()->addMinutes($i * 30);
            PomodoroSession::create([
                'user_id'          => $demo->id,
                'task_id'          => $task->id,
                'duration_minutes' => 25,
                'started_at'       => $start,
                'ended_at'         => $start->copy()->addMinutes(25),
                'created_at'       => $start->copy()->addMinutes(25),
            ]);
        }
    }

    private function studySession(int $userId, int $taskId, Carbon $start, Carbon $end, bool $completed): void
    {
        StudySession::create([
            'user_id'    => $userId,
            'task_id'    => $taskId,
            'start_time' => $start,
            'end_time'   => $end,
            'completed'  => $completed,
        ]);
    }
}
