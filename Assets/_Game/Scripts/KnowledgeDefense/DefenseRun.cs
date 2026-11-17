using System;
using System.Collections.Generic;
using UnityEngine;

namespace GameGiaoDuc.KnowledgeDefense
{
    [Serializable]
    public sealed class DefenseContent
    {
        public int version, startCoins, startHealth, answerReward, upgradeCost;
        public TowerRule[] towers;
        public WaveRule[] waves;
        public SampleQuestion[] questions;
    }

    [Serializable]
    public sealed class TowerRule
    {
        public string id, label, description;
        public int cost;
        public float range, damage, interval, slowFactor;
    }

    [Serializable]
    public sealed class WaveRule
    {
        public int count;
        public float health, speed, spawnInterval;
    }

    [Serializable]
    public sealed class SampleQuestion
    {
        public string id, text, explanation;
        public string[] choices;
        public int answer;
    }

    public enum DefensePhase { Welcome, Quiz, Feedback, Build, Wave, Won, Lost }

    public sealed class DefenseRun
    {
        public const int QuestionsPerWave = 3;
        public const float Step = 1f / 30;
        public static readonly Vector2[] Route =
        {
            new(24, 112), new(219, 112), new(219, 356),
            new(502, 356), new(502, 150), new(725, 150)
        };
        public static readonly Vector2[] Pads =
        {
            new(134, 188), new(295, 163), new(148, 304), new(301, 287),
            new(410, 296), new(566, 286), new(590, 221), new(633, 78)
        };

        public sealed class Tower
        {
            public int Pad, Type, Rank = 1;
            public float Cooldown;
            public Enemy Target;
        }

        public sealed class Enemy
        {
            public float Health, Distance, SlowUntil, SlowFactor = 1;
        }

        private readonly List<Tower> towers = new();
        private readonly List<Enemy> enemies = new();
        private readonly float[] routeLengths = new float[Route.Length];
        private float elapsed, nextSpawn;
        private int spawned;

        public DefenseContent Content { get; }
        public DefensePhase Phase { get; private set; } = DefensePhase.Welcome;
        public int Coins { get; private set; }
        public int Health { get; private set; }
        public int Correct { get; private set; }
        public int Answered { get; private set; }
        public int WavesCleared { get; private set; }
        public int ChosenAnswer { get; private set; }
        public int ResolvedEnemies { get; private set; }
        public int WaveNumber => Mathf.Min(WavesCleared + 1, Content.waves.Length);
        public int QuestionNumber => Answered - (Phase == DefensePhase.Feedback ? 1 : 0);
        public SampleQuestion Question => Content.questions[QuestionNumber];
        public IReadOnlyList<Tower> Towers => towers;
        public IReadOnlyList<Enemy> Enemies => enemies;

        public DefenseRun(DefenseContent content)
        {
            Content = content;
            Coins = content.startCoins;
            Health = content.startHealth;
            for (int i = 1; i < Route.Length; i++)
                routeLengths[i] = routeLengths[i - 1] + Vector2.Distance(Route[i - 1], Route[i]);
        }

        public void Begin()
        {
            if (Phase == DefensePhase.Welcome) Phase = DefensePhase.Quiz;
        }

        public void Answer(int option)
        {
            if (Phase != DefensePhase.Quiz || option < 0 || option >= Question.choices.Length) return;
            ChosenAnswer = option;
            if (option == Question.answer)
            {
                Correct++;
                Coins += Content.answerReward;
            }

            Answered++;
            Phase = DefensePhase.Feedback;
        }

        public void Continue()
        {
            if (Phase != DefensePhase.Feedback) return;
            Phase = Answered % QuestionsPerWave == 0 ? DefensePhase.Build : DefensePhase.Quiz;
        }

        public Tower AtPad(int pad) => towers.Find(tower => tower.Pad == pad);

        public bool Place(int pad, int type)
        {
            if (Phase != DefensePhase.Build || pad < 0 || pad >= Pads.Length ||
                type < 0 || type >= Content.towers.Length || AtPad(pad) != null) return false;
            int cost = Content.towers[type].cost;
            if (Coins < cost) return false;
            Coins -= cost;
            towers.Add(new Tower { Pad = pad, Type = type });
            return true;
        }

        public bool Upgrade(int pad)
        {
            if (Phase != DefensePhase.Build || Coins < Content.upgradeCost) return false;
            var tower = AtPad(pad);
            if (tower == null || tower.Rank != 1) return false;
            Coins -= Content.upgradeCost;
            tower.Rank++;
            return true;
        }

        public void BeginWave()
        {
            if (Phase != DefensePhase.Build) return;
            elapsed = nextSpawn = 0;
            ResolvedEnemies = spawned = 0;
            foreach (var tower in towers)
            {
                tower.Cooldown = 0;
                tower.Target = null;
            }
            Phase = DefensePhase.Wave;
        }

        public float Range(Tower tower) => Content.towers[tower.Type].range + (tower.Rank - 1) * 28;

        public Vector2 Position(float distance)
        {
            for (int i = 1; i < Route.Length; i++)
                if (distance <= routeLengths[i])
                    return Vector2.Lerp(Route[i - 1], Route[i],
                        (distance - routeLengths[i - 1]) / (routeLengths[i] - routeLengths[i - 1]));
            return Route[^1];
        }

        public void Tick()
        {
            if (Phase != DefensePhase.Wave) return;
            var wave = Content.waves[WavesCleared];
            elapsed += Step;
            if (elapsed >= nextSpawn && spawned < wave.count)
            {
                enemies.Add(new Enemy { Health = wave.health });
                spawned++;
                nextSpawn += wave.spawnInterval;
            }

            foreach (var tower in towers) Fire(tower);
            for (int index = enemies.Count - 1; index >= 0; index--)
            {
                var enemy = enemies[index];
                enemy.Distance += wave.speed * (enemy.SlowUntil > elapsed ? enemy.SlowFactor : 1) * Step;
                bool escaped = enemy.Distance >= routeLengths[^1];
                if (enemy.Health > 0 && !escaped) continue;
                enemies.RemoveAt(index);
                ResolvedEnemies++;
                if (enemy.Health > 0 && escaped && --Health == 0)
                {
                    Phase = DefensePhase.Lost;
                    return;
                }
            }

            if (ResolvedEnemies != wave.count) return;
            WavesCleared++;
            Phase = WavesCleared == Content.waves.Length ? DefensePhase.Won : DefensePhase.Quiz;
        }

        private void Fire(Tower tower)
        {
            tower.Cooldown -= Step;
            if (tower.Cooldown > 0) return;
            var rule = Content.towers[tower.Type];
            float radius = Range(tower);
            Enemy target = null;
            foreach (var enemy in enemies)
                if (enemy.Health > 0 && (target == null || enemy.Distance > target.Distance) &&
                    (Position(enemy.Distance) - Pads[tower.Pad]).sqrMagnitude <= radius * radius)
                    target = enemy;

            if (target == null) return;
            tower.Target = target;
            tower.Cooldown = rule.interval;
            target.Health -= rule.damage * (tower.Rank == 2 ? 1.65f : 1);
            if (rule.slowFactor >= 1) return;
            target.SlowFactor = rule.slowFactor;
            target.SlowUntil = elapsed + 0.95f;
        }
    }
}
