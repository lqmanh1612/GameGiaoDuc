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
        public DefenseMap[] maps;
        public DefenseDifficulty[] difficulties;
    }

    [Serializable]
    public sealed class TowerRule
    {
        public string id, label, description, role;
        public int cost, upgradeCost, maxTargets = 1;
        public float range, damage, interval, slowFactor = 1, radius, chainRange, falloff = 1, burnDamage, burnDuration;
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

    [Serializable]
    public sealed class DefenseTerrain
    {
        public string kind;
        public float x, y, width, height;
    }

    [Serializable]
    public sealed class DefenseMap
    {
        public string id, label, description;
        public float healthFactor = 1;
        public Vector2[] route, pads;
        public int[] vantagePads;
        public DefenseTerrain[] terrain;
    }

    [Serializable]
    public sealed class DefenseDifficulty
    {
        public string id, label;
        public int startCoins, answerReward, health;
        public float enemyHealth = 1;
    }

    public enum DefensePhase
    {
        Welcome, Quiz, Feedback, Build, Wave, Won, Lost
    }

    public enum DefenseTarget
    {
        First, Strong, Near
    }

    public sealed class DefenseRun
    {
        public const int QuestionsPerWave = 3;
        public const float Step = 1f / 30;
        // Legacy defaults retained for original tooling; each run uses its chosen map.
        public static readonly Vector2[] Route = {
            new(24, 112),
            new(219, 112),
            new(219, 356),
            new(502, 356),
            new(502, 150),
            new(725, 150)
            };
        public static readonly Vector2[] Pads = {
            new(134, 188),
            new(295, 163),
            new(148, 304),
            new(301, 287),
            new(410, 296),
            new(566, 286),
            new(590, 221),
            new(633, 78)
            };

        public sealed class Tower
        {
            public int Pad, Type, Rank = 1, Invested;
            public float Cooldown;
            public Enemy Target;
            public DefenseTarget Priority;
        }

        public sealed class Enemy
        {
            public float Health, MaxHealth, Distance, SlowUntil, SlowFactor = 1, BurnUntil, BurnDamage;
        }

        public struct Hit
        {
            public Vector2 From, To;
            public int Type;
            public bool Area;
            public float Radius, Intensity;
        }

        readonly List<Tower> towers = new();
        readonly List<Enemy> enemies = new();
        readonly List<Enemy> chain = new();
        readonly List<Hit> hits = new();
        readonly float[] routeLengths;
        float elapsed, nextSpawn;
        int spawned;
        public DefenseContent Content { get; }
        public DefenseMap Map { get; }
        public DefenseDifficulty Difficulty { get; }

        public Vector2[] RoutePoints => Map.route;

        public Vector2[] PadPoints => Map.pads;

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

        public IReadOnlyList<Hit> Hits => hits;

        public int Reward => Difficulty.answerReward;

        public float WaveHealth => Content.waves[Mathf.Min(
            WavesCleared,
            Content.waves.Length - 1)].health * Map.healthFactor * Difficulty.enemyHealth;

        public DefenseRun(DefenseContent content, int map = 0, int difficulty = 1)
        {
            Content = content;
            Map = content.maps != null && content.maps.Length > 0
                ? content.maps[Mathf.Clamp(map, 0, content.maps.Length - 1)]
                : new DefenseMap { route = Route, pads = Pads, label = "Vườn thư viện" };
            Difficulty = content.difficulties != null && content.difficulties.Length > 0
                ? content.difficulties[Mathf.Clamp(difficulty, 0, content.difficulties.Length - 1)]
                : new DefenseDifficulty
                {
                    startCoins = content.startCoins,
                    health = content.startHealth,
                    answerReward = content.answerReward,
                    label = "Tiêu chuẩn"
                };
            if (Map.route == null || Map.route.Length < 2 || Map.pads == null || Map.pads.Length == 0)
                throw new ArgumentException("Invalid defense map");
            Coins = Difficulty.startCoins;
            Health = Difficulty.health;
            routeLengths = new float[Map.route.Length];
            for (int i = 1; i < Map.route.Length; i++)
            {
                float length = Vector2.Distance(Map.route[i - 1], Map.route[i]);
                if (length <= 0)
                    throw new ArgumentException("Zero length route segment");
                routeLengths[i] = routeLengths[i - 1] + length;
            }
        }

        public void Begin()
        {
            if (Phase == DefensePhase.Welcome)
                Phase = DefensePhase.Quiz;
        }

        public void Answer(int option)
        {
            if (Phase != DefensePhase.Quiz || option < 0 || option >= Question.choices.Length)
                return;
            ChosenAnswer = option;
            if (option == Question.answer)
            {
                Correct++;
                Coins += Reward;
            }
            Answered++;
            Phase = DefensePhase.Feedback;
        }

        public void Continue()
        {
            if (Phase == DefensePhase.Feedback)
                Phase = Answered % QuestionsPerWave == 0 ? DefensePhase.Build : DefensePhase.Quiz;
        }

        public Tower AtPad(int pad) => towers.Find(t => t.Pad == pad);

        public bool Place(int pad, int type)
        {
            if (Phase != DefensePhase.Build
                || pad < 0
                || pad >= PadPoints.Length
                || type < 0
                || type >= Content.towers.Length
                || AtPad(pad) != null)
                return false;
            int cost = Content.towers[type].cost;
            if (cost <= 0 || Coins < cost)
                return false;
            Coins -= cost;
            towers.Add(new Tower { Pad = pad, Type = type, Invested = cost });
            return true;
        }

        public int UpgradePrice(Tower t) => (Content.towers[t.Type].upgradeCost > 0
            ? Content.towers[t.Type].upgradeCost
            : Content.upgradeCost) * t.Rank;

        public bool Upgrade(int pad)
        {
            var t = AtPad(pad);
            if (Phase != DefensePhase.Build || t == null || t.Rank >= 3 || Coins < UpgradePrice(t))
                return false;
            int cost = UpgradePrice(t);
            Coins -= cost;
            t.Invested += cost;
            t.Rank++;
            return true;
        }

        public int SellPrice(Tower t) => Mathf.FloorToInt(t.Invested * .65f);

        public bool Sell(int pad)
        {
            var t = AtPad(pad);
            if (Phase != DefensePhase.Build || t == null)
                return false;
            Coins += SellPrice(t);
            towers.Remove(t);
            return true;
        }

        public void CyclePriority(int pad)
        {
            var t = AtPad(pad);
            if (Phase == DefensePhase.Build && t != null)
                t.Priority = (DefenseTarget)(((int)t.Priority + 1) % 3);
        }

        public void BeginWave()
        {
            if (Phase != DefensePhase.Build)
                return;
            elapsed = nextSpawn = 0;
            ResolvedEnemies = spawned = 0;
            enemies.Clear();
            hits.Clear();
            foreach (var t in towers)
            {
                t.Cooldown = 0;
                t.Target = null;
            }
            Phase = DefensePhase.Wave;
        }

        public bool HighGround(int pad) => Map.vantagePads != null && Array.IndexOf(Map.vantagePads, pad) >= 0;

        public float Time => elapsed;

        public float Range(Tower t) => Content.towers[t.Type].range + (t.Rank - 1) * 18 + (HighGround(t.Pad) ? 20 : 0);

        public float Damage(Tower t) => Content.towers[t.Type].damage * (1 + (t.Rank - 1) * .55f);

        public Vector2 Position(float distance)
        {
            for (int i = 1; i < RoutePoints.Length; i++)
                if (distance <= routeLengths[i])
                    return Vector2.Lerp(
                        RoutePoints[i - 1],
                        RoutePoints[i],
                        (distance - routeLengths[i - 1]) / (routeLengths[i] - routeLengths[i - 1]));
            return RoutePoints[RoutePoints.Length - 1];
        }

        public void Tick()
        {
            hits.Clear();
            if (Phase != DefensePhase.Wave)
                return;
            var wave = Content.waves[WavesCleared];
            elapsed += Step;
            if (elapsed >= nextSpawn && spawned < wave.count)
            {
                enemies.Add(new Enemy { Health = WaveHealth, MaxHealth = WaveHealth });
                spawned++;
                nextSpawn += wave.spawnInterval;
            }
            foreach (var t in towers)
                Fire(t);
            for (int i = enemies.Count - 1; i >= 0; i--)
            {
                var e = enemies[i];
                if (e.Health > 0 && e.BurnUntil > elapsed)
                    e.Health -= e.BurnDamage * Step;
                if (e.Health > 0)
                    e.Distance += wave.speed * (e.SlowUntil > elapsed ? e.SlowFactor : 1) * Step;
                bool escaped = e.Distance >= routeLengths[routeLengths.Length - 1];
                if (e.Health > 0 && !escaped)
                    continue;
                enemies.RemoveAt(i);
                ResolvedEnemies++;
                if (e.Health > 0 && escaped && --Health <= 0)
                {
                    Health = 0;
                    Phase = DefensePhase.Lost;
                    return;
                }
            }
            if (ResolvedEnemies != wave.count)
                return;
            WavesCleared++;
            Phase = WavesCleared == Content.waves.Length ? DefensePhase.Won : DefensePhase.Quiz;
        }

        Enemy Select(Tower t)
        {
            Enemy target = null;
            float radius = Range(t), best = float.MinValue;
            foreach (var e in enemies)
            {
                float d = (Position(e.Distance) - PadPoints[t.Pad]).sqrMagnitude;
                if (e.Health <= 0 || d > radius * radius)
                    continue;
                float value = t.Priority == DefenseTarget.Strong
                    ? e.Health
                    : t.Priority == DefenseTarget.Near ? -d : e.Distance;
                if (value > best)
                {
                    best = value;
                    target = e;
                }
            }
            return target;
        }

        void Strike(Tower t, Enemy e, float multiplier, Vector2 from, bool visual = true)
        {
            var r = Content.towers[t.Type];
            e.Health -= Damage(t) * multiplier;
            if (r.slowFactor < 1)
            {
                e.SlowFactor = e.SlowUntil > elapsed ? Mathf.Min(e.SlowFactor, r.slowFactor) : r.slowFactor;
                e.SlowUntil = elapsed + 1.1f;
            }
            if (r.burnDamage > 0)
            {
                e.BurnDamage = Mathf.Max(
                    e.BurnUntil > elapsed ? e.BurnDamage : 0,
                    r.burnDamage * (1 + (t.Rank - 1) * .4f));
                e.BurnUntil = elapsed + r.burnDuration;
            }
            if (visual)
                hits.Add(new Hit { From = from, To = Position(e.Distance), Type = t.Type, Intensity = multiplier });
        }

        void Fire(Tower t)
        {
            t.Cooldown -= Step;
            if (t.Cooldown > 0)
                return;
            var target = Select(t);
            if (target == null)
                return;
            var rule = Content.towers[t.Type];
            t.Target = target;
            t.Cooldown = rule.interval;
            var point = Position(target.Distance);
            if (rule.radius > 0)
            {
                foreach (var e in enemies)
                    if (e.Health > 0 && (Position(e.Distance) - point).sqrMagnitude <= rule.radius * rule.radius)
                        Strike(t, e, 1, PadPoints[t.Pad], false);
                hits.Add(new Hit { From = PadPoints[t.Pad], To = point, Type = t.Type });
                hits.Add(new Hit { From = point, To = point, Type = t.Type, Area = true, Radius = rule.radius });
            }
            else if (rule.maxTargets > 1)
            {
                chain.Clear();
                var next = target;
                Vector2 from = PadPoints[t.Pad];
                float multiplier = 1;
                for (int i = 0; i < rule.maxTargets + t.Rank - 1 && next != null; i++)
                {
                    chain.Add(next);
                    var end = Position(next.Distance);
                    Strike(t, next, multiplier, from);
                    from = end;
                    multiplier *= rule.falloff;
                    Enemy nearest = null;
                    float distance = rule.chainRange * rule.chainRange;
                    foreach (var e in enemies)
                    {
                        if (e.Health <= 0 || chain.Contains(e))
                            continue;
                        float d = (Position(e.Distance) - end).sqrMagnitude;
                        if (d <= distance)
                        {
                            distance = d;
                            nearest = e;
                        }
                    }
                    next = nearest;
                }
            }
            else
                Strike(t, target, 1, PadPoints[t.Pad]);
        }
    }
}
