using System;
using System.Collections.Generic;
using UnityEngine;

namespace GameGiaoDuc.MonsterBrawl
{
    [Serializable]
    public sealed class BrawlContent
    {
        public int version, maxHealth, baseDamage;
        public float duration, playerSpeed, pickupRadius, attackRange, attackDelay;
        public int[] xpGates;
        public BrawlUpgrade[] upgrades;
        public BrawlQuestion[] questions;
    }

    [Serializable]
    public sealed class BrawlUpgrade
    {
        public string name, description;
        public int value;
    }

    [Serializable]
    public sealed class BrawlQuestion
    {
        public string text, explanation;
        public string[] choices;
        public int answer;
    }

    public enum BrawlPhase
    {
        Welcome, Quiz, Feedback, Upgrade, Arena, Won, Lost
    }

    public sealed class BrawlRun
    {
        public const float Width = 818, Height = 497, Step = 1f / 30;
        public const int MaxMonsters = 32, MaxCrystals = 48;

        public sealed class Monster
        {
            public Vector2 Position;
            public float Health, Speed;
            public bool Runner;
        }

        private readonly List<Monster> monsters = new();
        private readonly List<Vector2> crystals = new();
        private float spawnIn, attackIn, invulnerable;
        private int spawned;
        private float speed;
        private int damage;

        public BrawlContent Content { get; }
        public BrawlPhase Phase { get; private set; }
        public Vector2 Player { get; private set; } = new(Width / 2, Height / 2);
        public Vector2 AttackTarget { get; private set; }
        public float AttackFlash { get; private set; }
        public float TimeAlive { get; private set; }
        public int Health { get; private set; }
        public int MaxHealth { get; private set; }
        public int Kills { get; private set; }
        public int Xp { get; private set; }
        public int Correct { get; private set; }
        public int Answered { get; private set; }
        public int SelectedAnswer { get; private set; }
        public int[] UpgradeRanks { get; } = new int[3];

        public int QuestionIndex => Phase == BrawlPhase.Quiz ? Answered : Answered - 1;

        public BrawlQuestion Question => Content.questions[QuestionIndex];

        public IReadOnlyList<Monster> Monsters => monsters;

        public IReadOnlyList<Vector2> Crystals => crystals;

        public BrawlRun(BrawlContent content)
        {
            Content = content;
            Health = MaxHealth = content.maxHealth;
            speed = content.playerSpeed;
            damage = content.baseDamage;
        }

        public void Begin()
        {
            if (Phase == BrawlPhase.Welcome)
                Phase = BrawlPhase.Quiz;
        }

        public void Answer(int option)
        {
            if (Phase != BrawlPhase.Quiz || option < 0 || option >= Question.choices.Length)
                return;
            SelectedAnswer = option;
            if (option == Question.answer)
                Correct++;
            Answered++;
            Phase = BrawlPhase.Feedback;
        }

        public void Acknowledge()
        {
            if (Phase != BrawlPhase.Feedback)
                return;
            Phase = SelectedAnswer == Question.answer ? BrawlPhase.Upgrade : BrawlPhase.Arena;
        }

        public void Upgrade(int type)
        {
            if (Phase != BrawlPhase.Upgrade || type < 0 || type >= UpgradeRanks.Length)
                return;
            int value = Content.upgrades[type].value;
            UpgradeRanks[type]++;
            switch (type)
            {
                case 0:
                    damage += value;
                    break;
                case 1:
                    speed += value;
                    break;
                case 2:
                    MaxHealth++;
                    Health = Mathf.Min(MaxHealth, Health + value);
                    break;
            }
            Phase = BrawlPhase.Arena;
        }

        public void Tick(Vector2 movement)
        {
            if (Phase != BrawlPhase.Arena)
                return;
            TimeAlive += Step;
            invulnerable -= Step;
            AttackFlash -= Step;
            var next = Player + Vector2.ClampMagnitude(movement, 1) * (speed * Step);
            Player = new Vector2(Mathf.Clamp(next.x, 20, Width - 20), Mathf.Clamp(next.y, 20, Height - 20));
            Spawn();
            Attack();
            AdvanceMonsters();
            if (Health == 0)
            {
                Phase = BrawlPhase.Lost;
                return;
            }

            CollectCrystals();
            if (Answered < Content.xpGates.Length && Xp >= Content.xpGates[Answered])
                Phase = BrawlPhase.Quiz;
            else if (TimeAlive >= Content.duration && Answered == Content.questions.Length)
                Phase = BrawlPhase.Won;
        }

        private void Spawn()
        {
            spawnIn -= Step;
            if (spawnIn > 0 || monsters.Count >= MaxMonsters)
                return;
            float at = .25f + ((spawned / 4 * 37) % 51) * .01f;
            Vector2 position = (spawned % 4) switch
            {
                0 => new Vector2(12, Height * at),
                1 => new Vector2(Width - 12, Height * (1 - at)),
                2 => new Vector2(Width * at, 12),
                _ => new Vector2(Width * (1 - at), Height - 12)
            };
            bool runner = spawned % 5 == 4;
            spawned++;
            monsters.Add(new Monster
            {
                Position = position,
                Runner = runner,
                Speed = (runner ? 116 : 77) + Mathf.Min(TimeAlive * .85f, 32),
                Health = Mathf.Min(65, 18 + Mathf.Floor(TimeAlive / 7) * 7 + (runner ? 5 : 0))
            });
            spawnIn = Mathf.Max(.36f, 1.25f - TimeAlive / 49);
        }

        private void Attack()
        {
            attackIn -= Step;
            if (attackIn > 0)
                return;
            int nearest = -1;
            float distance = Content.attackRange * Content.attackRange;
            for (int i = 0; i < monsters.Count; i++)
            {
                float candidate = (monsters[i].Position - Player).sqrMagnitude;
                if (candidate >= distance)
                    continue;
                nearest = i;
                distance = candidate;
            }
            if (nearest < 0)
                return;
            var monster = monsters[nearest];
            AttackTarget = monster.Position;
            AttackFlash = .12f;
            attackIn = Content.attackDelay;
            monster.Health -= damage;
            if (monster.Health > 0)
                return;
            Kills++;
            if (crystals.Count == MaxCrystals)
                crystals.RemoveAt(0);
            crystals.Add(monster.Position);
            monsters.RemoveAt(nearest);
        }

        private void AdvanceMonsters()
        {
            foreach (var monster in monsters)
            {
                monster.Position = Vector2.MoveTowards(monster.Position, Player, monster.Speed * Step);
                if (invulnerable > 0 || (monster.Position - Player).sqrMagnitude > 29 * 29)
                    continue;
                Health--;
                invulnerable = 0.82f;
            }
        }

        private void CollectCrystals()
        {
            for (int i = crystals.Count - 1; i >= 0; i--)
            {
                Vector2 p = crystals[i];
                if ((p - Player).sqrMagnitude > Content.pickupRadius * Content.pickupRadius)
                    continue;
                crystals[i] = Vector2.MoveTowards(p, Player, 260 * Step);
                if ((crystals[i] - Player).sqrMagnitude > 18 * 18)
                    continue;
                crystals.RemoveAt(i);
                Xp++;
            }
        }
    }
}
