// JSON is valid YAML 1.2. Generate the project-owned contract without adding tooling dependencies.
import fs from 'node:fs';
const uuid = { type: 'string', format: 'uuid' },
  text = { type: 'string' },
  title = { type: 'string', minLength: 1, maxLength: 160 },
  order = { type: 'integer', minimum: 1, maximum: 10000 },
  version = { type: 'integer', minimum: 1 };
const object = (properties: Record<string, unknown>, required = Object.keys(properties)) => ({
  type: 'object',
  additionalProperties: false,
  required,
  properties,
});
const array = (items: unknown, maxItems = 100) => ({ type: 'array', items, maxItems });
const ref = (name: string) => ({ $ref: '#/components/schemas/' + name });
const csrf = { $ref: '#/components/parameters/Csrf' },
  id = { $ref: '#/components/parameters/Id' };
const paths: Record<string, any> = {};
function route(
  method: string,
  path: string,
  description: string,
  body?: unknown,
  publicRoute = false,
) {
  const item = (paths[path] ||= {});
  if (path.includes('{id}')) item.parameters = [id];
  item[method] = {
    description,
    ...(publicRoute ? { security: [] } : {}),
    ...(method === 'post' ? { parameters: [csrf] } : {}),
    ...(body
      ? { requestBody: { required: true, content: { 'application/json': { schema: body } } } }
      : {}),
    responses: {
      '200': { description },
      '400': { $ref: '#/components/responses/Error' },
      '401': { $ref: '#/components/responses/Error' },
      '403': { $ref: '#/components/responses/Error' },
      '404': { $ref: '#/components/responses/Error' },
      '409': { $ref: '#/components/responses/Error' },
      '422': { $ref: '#/components/responses/Error' },
    },
  };
}
route(
  'get',
  '/health',
  'Public readiness: {status:ok}; DB unavailable503 {status:unavailable}; no identifiers or secrets',
  undefined,
  true,
);
paths['/health'].get.responses['200'] = {
  description: 'Ready',
  content: { 'application/json': { schema: object({ status: { type: 'string', enum: ['ok'] } }) } },
};
paths['/health'].get.responses['503'] = {
  description: 'Database unavailable',
  content: {
    'application/json': { schema: object({ status: { type: 'string', enum: ['unavailable'] } }) },
  },
};
route('get', '/auth/csrf', 'Establish anonymous cookie and return csrfToken', undefined, true);
route(
  'post',
  '/auth/login',
  'Return user{id,displayName,role}, csrfToken; regenerate session',
  object({
    username: { ...text, minLength: 1, maxLength: 80 },
    password: { ...text, minLength: 1, maxLength: 128 },
  }),
  true,
);
paths['/auth/login'].post.responses['429'] = { $ref: '#/components/responses/Error' };
const rateLimited = { $ref: '#/components/responses/Error' };
const classroomResponse = object({ id: uuid, name: text, isActive: { type: 'boolean' } });
const codeResponse = object({
  classroom: classroomResponse,
  joinCode: { ...text, pattern: '^[A-HJ-NP-Z2-9]{10}$' },
});
function response(
  path: string,
  method: string,
  status: number,
  description: string,
  schema: unknown,
) {
  const responses = paths[path][method].responses;
  if (status !== 200) delete responses['200'];
  responses[String(status)] = { description, content: { 'application/json': { schema } } };
}
route(
  'post',
  '/auth/register',
  'Register an active STUDENT or TEACHER. Obtain anonymous session and CSRF token through /auth/csrf first. Use /auth/login after registration.',
  object(
    {
      username: { ...text, minLength: 1, maxLength: 80 },
      displayName: { ...text, minLength: 1, maxLength: 160 },
      password: { ...text, minLength: 12, maxLength: 72, description: 'At most 72 UTF-8 bytes.' },
      role: { ...text, enum: ['STUDENT', 'TEACHER'] },
      email: { ...text, format: 'email', maxLength: 254 },
    },
    ['username', 'displayName', 'password', 'role'],
  ),
  true,
);
response(
  '/auth/register',
  'post',
  201,
  'Account created. No authenticated session is issued.',
  object(
    {
      user: object({
        id: uuid,
        displayName: text,
        role: { ...text, enum: ['STUDENT', 'TEACHER'] },
      }),
      emailVerificationSent: { type: 'boolean' },
    },
    ['user'],
  ),
);
paths['/auth/register'].post.responses['429'] = rateLimited;
route(
  'get',
  '/classrooms',
  'Active memberships for STUDENT, owned classes for TEACHER, all classes for ADMIN.',
);
response(
  '/classrooms',
  'get',
  200,
  'Classes visible to the actor.',
  object({ classrooms: { type: 'array', items: classroomResponse } }),
);
route(
  'post',
  '/classrooms',
  'Teacher creates a class. Store the returned code before leaving this screen.',
  object({ name: { ...text, minLength: 1, maxLength: 120 } }),
);
response('/classrooms', 'post', 201, 'Class created with a join code.', codeResponse);
route(
  'post',
  '/classrooms/join',
  'Student joins using a valid code. Repeated join is idempotent. Removed students cannot rejoin by code.',
  object({
    code: {
      ...text,
      minLength: 10,
      maxLength: 10,
      pattern: '^[A-HJ-NP-Z2-9a-hj-np-z]{10}$',
      description: 'Trimmed and normalized to uppercase before validation.',
    },
  }),
);
response(
  '/classrooms/join',
  'post',
  200,
  'Membership established or already active.',
  object({ classroom: classroomResponse }),
);
paths['/classrooms/join'].post.responses['429'] = rateLimited;
route(
  'get',
  '/classrooms/{id}',
  'Class owner or Admin. Active members and aggregates of completed attempts attributed to the class.',
);
response(
  '/classrooms/{id}',
  'get',
  200,
  'Class, roster, shared topics and report.',
  object({
    classroom: object({
      ...classroomResponse.properties,
      ownerUserId: uuid,
      hasJoinCode: { type: 'boolean' },
    }),
    memberCount: { type: 'integer', minimum: 0 },
    enrollments: {
      type: 'array',
      items: object({
        joinedAt: { ...text, format: 'date-time' },
        student: object({ id: uuid, displayName: text }),
      }),
    },
    topics: { type: 'array', items: object({ id: uuid, title: text, status: text }) },
    quizSets: {
      type: 'array',
      items: object({ id: uuid, title: text, questionCount: { type: 'integer', minimum: 0 } }),
    },
    report: object({
      completedAttempts: { type: 'integer', minimum: 0 },
      learnersWithCompletedAttempts: { type: 'integer', minimum: 0 },
      averageAccuracy: { type: 'number', minimum: 0, maximum: 100, nullable: true },
    }),
  }),
);
route(
  'post',
  '/classrooms/{id}/code',
  'Class owner or Admin rotates the code if enabled, or disables future joins.',
  object({ enabled: { type: 'boolean' } }),
);
response(
  '/classrooms/{id}/code',
  'post',
  200,
  'Current class and a code only when enabled.',
  object({ classroom: classroomResponse, joinCode: { ...text, pattern: '^[A-HJ-NP-Z2-9]{10}$' } }, [
    'classroom',
  ]),
);
route(
  'post',
  '/classrooms/{id}/topics',
  'Attach a published class topic belonging to the class owner, or detach it.',
  object({ topicId: uuid, enabled: { type: 'boolean' } }),
);
response(
  '/classrooms/{id}/topics',
  'post',
  200,
  'Sharing updated.',
  object({ ok: { type: 'boolean', enum: [true] } }),
);
route(
  'post',
  '/classrooms/{id}/members/{studentId}/remove',
  'Class owner or Admin removes the membership. Existing play history is preserved.',
  object({}),
);
paths['/classrooms/{id}/members/{studentId}/remove'].parameters.push({
  name: 'studentId',
  in: 'path',
  required: true,
  schema: uuid,
});
response(
  '/classrooms/{id}/members/{studentId}/remove',
  'post',
  200,
  'Membership operation complete.',
  object({ ok: { type: 'boolean', enum: [true] } }),
);
route(
  'post',
  '/classrooms/{id}/close',
  'Class owner or Admin closes the class and disables the code.',
  object({}),
);
response(
  '/classrooms/{id}/close',
  'post',
  200,
  'Class closed.',
  object({ classroom: classroomResponse }),
);
route('get', '/auth/me', 'Authenticated user{id,displayName,role}');
route('post', '/auth/logout', 'Destroy session and clear cookie; {ok:true}');
const practiceSets = '/practice/quiz-sets';
route(
  'get',
  practiceSets,
  'Student catalogue for one active class. Empty for students with no access to the class. Counts published questions in each shared set; no questions or keys returned.',
);
paths[practiceSets].get.parameters = [
  { name: 'classroomId', in: 'query', required: true, schema: uuid },
];
const questionCount = { type: 'integer', minimum: 0 };
response(
  practiceSets,
  'get',
  200,
  'Quiz Sets visible to the student.',
  object({
    quizSets: {
      type: 'array',
      items: object({
        id: uuid,
        title,
        topic: object({ id: uuid, title }),
        teacher: text,
        counts: object({
          MULTIPLE_CHOICE: questionCount,
          TRUE_FALSE: questionCount,
          MATCHING: questionCount,
        }),
      }),
    },
    modes: {
      type: 'object',
      additionalProperties: object({
        type: text,
        count: questionCount,
        repeat: { type: 'boolean' },
      }),
    },
  }),
);
const practiceMode = {
  ...text,
  enum: ['CLASSIC_QUIZ', 'TRUE_FALSE', 'MATCHING_PAIRS', 'KNOWLEDGE_DEFENSE', 'MONSTER_BRAWL'],
};
route(
  'post',
  '/practice/runs',
  'Start a temporary student practice run from a shared set. Knowledge Defense and Monster Brawl need at least one published MCQ and draw shuffled cycles to fill 9 or 3 prompts, respectively. Other modes retain their required counts. Replaces the student’s prior practice run. No progress, result or report writes.',
  object({ classroomId: uuid, quizSetId: uuid, mode: practiceMode }),
);
response('/practice/runs', 'post', 200, 'Temporary run ID.', object({ id: uuid }));
route(
  'get',
  '/practice/runs/{id}',
  'Owner-only pinned question presentation and feedback for answers already submitted.',
);
route(
  'post',
  '/practice/runs/{id}/answers',
  'Grade the next answer without a timer. Identical replays return the same feedback. Answer keys are disclosed for this item only after submission.',
  object(
    {
      index: questionCount,
      optionId: text,
      pairs: array(object({ leftId: uuid, rightId: uuid }), 6),
    },
    ['index'],
  ),
);
route(
  'get',
  '/topics',
  'schemaVersion2; topics[{id,title,practiceUrl?}], published ordered only. Classroom topics without published levels include a same-origin practice link scoped to the topic.',
);
route(
  'get',
  '/topics/{id}/units',
  'schemaVersion2; topic{id,title}, totalLevels, completedLevels, units[{id,title,order,levels:Level[]}]',
);
for (const p of ['/levels', '/units/{id}/levels', '/me/progress'])
  route('get', p, 'schemaVersion2; levels:Level[], published learner view');
for (const endpoint of [
  '/topics',
  '/topics/{id}/units',
  '/levels',
  '/units/{id}/levels',
  '/me/progress',
]) {
  const operation = paths[endpoint].get;
  operation.description +=
    ' Defaults to published curriculum. A student can specify an active class they belong to.';
  operation.parameters = [{ name: 'classroomId', in: 'query', required: false, schema: uuid }];
}
route(
  'post',
  '/game-sessions',
  'Server pins revisions and rules. Returns id,status,totalItems,gameMode. Class lessons require classroomId and membership. requestId replay requires the same level and classroom.',
  object({ levelId: uuid, requestId: uuid, classroomId: uuid }, ['levelId', 'requestId']),
);
route(
  'get',
  '/game-sessions/{id}',
  'Owner-scoped result DTO plus gameMode,lastItemId,nullable feedback; reconcile before retry',
);
route(
  'get',
  '/game-sessions/{id}/current-item',
  'QUESTION{id,sequence,totalItems,text,options[{id,text}],totalScore,streak,allowedSeconds,deadlineAt,serverTime}; Matching BOARD adds left/right[{id,text}],totalPairs and omits options. totalItems counts boards (5), not pairs. Or status READY_TO_FINISH/COMPLETED/ABANDONED. Starts timer once; no key/explanation.',
);
const submittedPair = object({
  leftId: { ...text, minLength: 1, maxLength: 80 },
  rightId: { ...text, minLength: 1, maxLength: 80 },
});
route(
  'post',
  '/game-sessions/{id}/submissions',
  'Return correct,timedOut,awardedScore,speedBonus,comboBonus,totalScore,streak,correctAnswer,explanation. Matching adds correctPairs,totalPairs,acceptedWithinGrace,correctMappings AFTER submit. Canonically equivalent pair order idempotent; changed map409; duplicate/foreign IDs400. Matching complete-body receipt before DB waits: grace2000ms inclusive, speed0 at deadline; later zero. Classic/TF unchanged.',
  {
    oneOf: [
      object({ itemId: uuid, selectedOptionId: { ...text, maxLength: 80, nullable: true } }),
      object({ itemId: uuid, pairs: array(submittedPair, 6) }),
    ],
  },
);
for (const action of ['finish', 'abandon'])
  route(
    'post',
    '/game-sessions/{id}/' + action,
    action === 'finish'
      ? 'Atomic idempotent Result + best/progress/unlock; requires all items submitted'
      : 'Mark ACTIVE as ABANDONED, no completion awarded',
    action === 'finish' ? object({}) : undefined,
  );
route('get', '/history', 'results:Result[]; latest50 completed sessions owned by caller');
const roles = { ...text, enum: ['STUDENT', 'TEACHER', 'ADMIN'] };
route(
  'get',
  '/reports',
  'Teacher OWN_CONTENT / Admin SYSTEM only. COMPLETED sessions: summary, published counts, byMode, byLevel(mode-pinned), byQuizSetRevision. Metrics: completedAttempts,distinctLearners,passedAttempts,meanAccuracy(equal weight/session),weightedAccuracy(100*correctUnits/totalUnits),correctUnits,totalUnits. Empty accuracies null. difficultQuestions revision-specific with>=5completed attempts, no keys/secrets. Admin system accounts/active/completed sessions and process-lifetime4xx/5xx counters. Student403.',
);
route(
  'get',
  '/admin/users',
  'Admin only; users[{id,username,displayName,role,isActive}]. Never password hashes/session rows.',
);
route(
  'post',
  '/admin/users',
  'Admin only; create new account (no overwrite); bcryptcost12, password>=12characters and<=72UTF8bytes, generated hash never returned.',
  object({
    username: { ...text, minLength: 1, maxLength: 80 },
    displayName: { ...text, minLength: 1, maxLength: 160 },
    password: {
      ...text,
      minLength: 12,
      maxLength: 72,
      description: 'Also bounded to72UTF8bytes server-side',
    },
    role: roles,
  }),
);
route(
  'post',
  '/admin/users/{id}',
  'Admin only; self-change409. Transaction locks activeAdmins, rechecks actor, protects lastAdmin. Optimistic expectedRole/expectedActive mismatch409. Changed role/active deletes all target auth_sessions atomically; reactivate requires fresh login; preserve gameplay history.',
  object({
    role: roles,
    isActive: { type: 'boolean' },
    expectedRole: roles,
    expectedActive: { type: 'boolean' },
  }),
);
route(
  'post',
  '/admin/moderation',
  'Admin only; archive existing content with expectedStatus concurrency check. Question archive blocks new sessions using pinned question; Topic/Unit/Level hide path; QuizSet unavailable. Active snapshots/history/progress retained. Restore via existing validated publication, no hard delete.',
  object({
    kind: { ...text, enum: ['Topic', 'Unit', 'Level', 'QuizSet', 'Question'] },
    id: uuid,
    expectedStatus: { ...text, enum: ['DRAFT', 'PUBLISHED', 'ARCHIVED'] },
  }),
);
const q = {
  type: { type: 'string', enum: ['MULTIPLE_CHOICE', 'TRUE_FALSE'], default: 'MULTIPLE_CHOICE' },
  text: { ...text, maxLength: 4000 },
  explanation: { ...text, maxLength: 4000 },
  options: array(
    object({ id: { ...text, minLength: 1, maxLength: 40 }, text: { ...text, maxLength: 600 } }),
    4,
  ),
  correctOptionId: { ...text, maxLength: 40 },
};
const card = object({
  id: { ...text, minLength: 1, maxLength: 40 },
  text: { ...text, maxLength: 600 },
});
const board = {
  type: { ...text, enum: ['MATCHING'] },
  text: { ...text, maxLength: 4000 },
  explanation: { ...text, maxLength: 4000 },
  left: array(card, 6),
  right: array(card, 6),
  pairs: array(
    object({ leftId: { ...text, maxLength: 40 }, rightId: { ...text, maxLength: 40 } }),
    6,
  ),
};
const l = {
  gameMode: {
    type: 'string',
    enum: ['CLASSIC_QUIZ', 'TRUE_FALSE', 'MATCHING_PAIRS'],
    default: 'CLASSIC_QUIZ',
  },
  title,
  description: { ...text, maxLength: 2000 },
  unitId: uuid,
  sortOrder: order,
  quizSetRevisionId: { ...uuid, nullable: true },
};
route(
  'get',
  '/cms/content',
  'Private Teacher/Admin-owned topics(with units/levels/drafts), questions(drafts/latest revision), quizSets(items/publishedRevision/draftHash). Contains answer keys; NEVER use as learner DTO.',
);
route(
  'get',
  '/cms/my-sets',
  'Private owned editors; scope=curriculum is Admin-only and lists all CURRICULUM sets. Editors include topicId, distribution, publishedRevisionId, title, hash, status, dedicated(editable), sharedClassIds and question drafts/answer keys.',
);
paths['/cms/my-sets'].get.parameters = [
  { name: 'scope', in: 'query', required: false, schema: { type: 'string', enum: ['curriculum'] } },
];
route(
  'post',
  '/cms/my-sets',
  'Create an owned set. Without topicId creates a dedicated CLASSROOM Topic. Optional topicId requires Admin and an existing non-archived CURRICULUM Topic. Client UUID permits create retries.',
  object({ id: uuid, title, topicId: uuid }, ['id', 'title']),
);
route(
  'get',
  '/cms/my-sets/{id}',
  'Owned editor or Admin CURRICULUM editor. Includes private answers for authoring.',
);
route(
  'post',
  '/cms/my-sets/{id}/copy',
  'Copy a legacy set into dedicated storage with private question drafts. Original stays referenced by existing levels.',
  object({ id: uuid, expectedHash: { ...text, minLength: 64, maxLength: 64 } }),
);
route(
  'post',
  '/cms/my-sets/{id}/save',
  'Save entire ordered draft under set/question locks and expected hash. Shared questions use copy-on-write. At most100 questions.',
  object({
    title,
    expectedHash: { ...text, minLength: 64, maxLength: 64 },
    questions: array(
      object({
        id: uuid,
        value: {
          oneOf: [
            object(
              q,
              Object.keys(q).filter((k) => k !== 'type'),
            ),
            object(board),
          ],
        },
      }),
    ),
  }),
);
route(
  'post',
  '/cms/my-sets/{id}/share',
  'Validate and publish all questions and QuizSet revisions, then set exact owned active classes. Atomic transaction. Empty classes withdraw sharing. Hash mismatch409; invalid question422 with numbered errors.',
  object({
    expectedHash: { ...text, minLength: 64, maxLength: 64 },
    classroomIds: array(uuid),
  }),
);
route(
  'post',
  '/cms/my-sets/{id}/publish-curriculum',
  'Admin only. Require a PUBLISHED CURRICULUM Topic. Validate/publish all questions and set atomically with expectedHash. Return refreshed editor; no Topic/Unit/ClassTopic changes or automatic Level repin. Attach/publish a Level separately using existing versioned endpoints. Stale hash409; invalid content422.',
  object({ expectedHash: { ...text, minLength: 64, maxLength: 64 } }),
);
route(
  'post',
  '/cms/topics',
  'Create owned DRAFT Topic and private metadata draft.',
  object({ title, sortOrder: order }),
);
route(
  'post',
  '/cms/units',
  'Create DRAFT Unit in an owned Topic with a private metadata draft.',
  object({ topicId: uuid, title, sortOrder: order }),
);
for (const kind of ['topics', 'units']) {
  const resource = '/cms/' + kind + '/{id}';
  route(
    'post',
    resource + '/open-draft',
    'Open existing private metadata draft or copy current metadata on first use.',
    object({}),
  );
  route(
    'post',
    resource + '/draft',
    'Save metadata using the expected draft version. Published positions are locked.',
    object({
      title,
      sortOrder: {
        type: 'integer',
        description: 'Keep the existing position for Units and published Topics.',
      },
      version,
    }),
  );
  route(
    'post',
    resource + '/publish',
    'Atomically publish metadata. Units require a published Topic. Send the current version. Legacy empty requests are allowed for a version-1 draft.',
    object({ version }, []),
  );
}
for (const kind of ['units', 'levels']) {
  route(
    'post',
    '/cms/' + kind + '/{id}/move-draft',
    'Swap adjacent unpublished siblings and increment both draft versions atomically.',
    object({
      direction: { ...text, enum: ['up', 'down'] },
      version,
      neighborId: uuid,
      neighborVersion: version,
    }),
  );
}
route(
  'post',
  '/cms/questions',
  'Create owned MCQ/TRUE_FALSE/MATCHING Question and QuestionDraft (incomplete draft allowed); immutable type. Matching publication requires3–6 unambiguous pairs.',
  {
    oneOf: [
      object(
        q,
        Object.keys(q).filter((k) => k !== 'type'),
      ),
      object(board),
    ],
  },
);
route(
  'post',
  '/cms/questions/{id}/open-draft',
  'Get owned draft, lazily copy latest immutable revision if missing',
);
route(
  'post',
  '/cms/questions/{id}/draft',
  'Save QuestionDraft; optimistic version increments; stale409',
  {
    oneOf: [
      object({ ...q, version }, [...Object.keys(q).filter((k) => k !== 'type'), 'version']),
      object({ ...board, version }),
    ],
  },
);
route(
  'post',
  '/cms/questions/{id}/publish',
  'Validate matching question type; immutable QuestionRevision + pointer + draft version atomic',
  object({ version }),
);
route(
  'post',
  '/cms/quiz-sets',
  'Owned DRAFT QuizSet; ordered unique owned question IDs',
  object({ topicId: uuid, title, questionIds: array(uuid) }),
);
route(
  'post',
  '/cms/quiz-sets/{id}/items',
  'Save draft membership under parent lock; hash mismatch409',
  object({ questionIds: array(uuid), expectedHash: { ...text, minLength: 64, maxLength: 64 } }),
);
route(
  'post',
  '/cms/quiz-sets/{id}/publish',
  'Require >=1 valid published supported question; pin immutable revisions; each Level separately requires10 MCQ/TF questions or5 MATCHING boards. Identical ordered revisions reuse current revision and restore PUBLISHED.',
  object({ expectedHash: { ...text, minLength: 64, maxLength: 64 } }),
);
route(
  'post',
  '/cms/quiz-sets/{id}/archive',
  'Archive under lock; new sessions blocked, history preserved',
);
route(
  'post',
  '/cms/levels',
  'DRAFT Level + LevelDraft: Classic/TF rulesv1 fixed10/15s; Matching rulesv2 fixed5/45s/grace2000ms. Pass60.',
  object(
    l,
    Object.keys(l).filter((k) => k !== 'gameMode'),
  ),
);
route(
  'post',
  '/cms/levels/{id}/open-draft',
  'Get owned LevelDraft or lazily copy published supported configuration',
);
route(
  'post',
  '/cms/levels/{id}/draft',
  'Save draft; same Topic; published move/reorder denied409',
  object({ ...l, version }, [...Object.keys(l).filter((k) => k !== 'gameMode'), 'version']),
);
route(
  'get',
  '/cms/levels/{id}/preview',
  'Private {levelId,quizSetId(nullable source set UUID),draft,problems[],availableCount,requiredCount,seconds,questions[]{revisionId,content,answerKey}}; first10 MCQ/TF or5 Matching boards. No scoring/progress writes',
);
route(
  'post',
  '/cms/levels/{id}/publish',
  'Validate parent publication/count/ownership and atomic LevelRevision/pointer/metadata + draft version',
  object({ version }),
);

route(
  'get',
  '/account',
  'Student/Teacher own profile: user{id,username,displayName,role,verifiedEmail,emailVerifiedAt}; no hash/tokens',
);
route(
  'post',
  '/account/profile',
  'Student/Teacher updates own displayName only; immutable username/role; ownership from cookie',
  object({ displayName: title }),
);
route(
  'post',
  '/account/password',
  'ADR0014 current password required; new password 12..72 chars and <=72 UTF8 bytes, confirmation equal; atomic bcrypt rotation and revoke ALL sessions including current; require login; wrong current password400, concurrent change409, rate limit429',
  object({
    currentPassword: { ...text, minLength: 1, maxLength: 200 },
    newPassword: { ...text, minLength: 12, maxLength: 72 },
    confirmation: { ...text, maxLength: 200 },
  }),
);
paths['/account/password'].post.responses['429'] = rateLimited;
route(
  'get',
  '/practice/history',
  'Student own durable practice summaries; limit1..100 default50 and offset0..4900. Status ACTIVE/ANSWERED/ABANDONED/EXPIRED; answered/total prompts and correct/total units, nullable accuracy. No private presentations/keys. Historical summary remains readable after class exit. No official score/star/unlock writes.',
);
route(
  'get',
  '/practice/reports',
  'Teacher OWN_SETS_AND_CLASSES or Admin SYSTEM; bounded durable practice report with 30-day default, optional classroomId/quizSetId/studentUserId/mode/from/to filters; pagination limit1..100 offset0..4900. Summary over at most5000 newest matching runs; truncated flag mandatory when count exceeds cap. Only ANSWERED runs contribute completed accuracy; repeated prompts count individually. Client WON/LOST is unverified context, not academic completion.',
);
route(
  'post',
  '/practice/runs/{id}/finish',
  'Record optional unverified game outcome; idempotent same outcome, conflicting outcome409; STOPPED can abandon active run. ANSWERED status derives exclusively from persisted answer sequence. Recheck own run and active class/content permissions.',
  object({ outcome: { ...text, enum: ['WON', 'LOST', 'STOPPED'] } }, []),
);
paths['/practice/runs'].post.description =
  'ADR0015 durable isolated practice run, one active/student. Pin immutable revisions and randomized/repeated sequence; expire after one hour. New run abandons prior active run without deleting history. Optional requestId UUID makes creation retries idempotent. No official score, stars, progression or official reports change.';
paths['/practice/runs'].post.requestBody.content['application/json'].schema.properties.requestId =
  uuid;
paths['/practice/runs/{id}'].get.description =
  'Owned persisted run with public questions, stored feedback and effective status; recheck current class and content access. Sequence and feedback survive API restart. No private answer snapshots.';
paths['/practice/runs/{id}/answers'].post.description =
  'Persist ordered server-evaluated answer under run row lock and unique item constraint. Same canonical answer retry returns identical feedback; conflicting409. Last required answer marks ANSWERED. Inactive/expired run rejects new answers. No official scores or progression writes.';
for (const endpoint of ['/practice/history', '/practice/reports'])
  paths[endpoint].get.parameters = [
    {
      name: 'limit',
      in: 'query',
      schema: { type: 'integer', minimum: 1, maximum: 100, default: 50 },
    },
    {
      name: 'offset',
      in: 'query',
      schema: { type: 'integer', minimum: 0, maximum: 4900, default: 0 },
    },
  ];
for (const name of ['classroomId', 'quizSetId', 'studentUserId', 'mode', 'from', 'to'])
  paths['/practice/reports'].get.parameters.push({
    name,
    in: 'query',
    schema: ['classroomId', 'quizSetId', 'studentUserId'].includes(name)
      ? uuid
      : name === 'mode'
        ? {
            type: 'string',
            enum: [
              'CLASSIC_QUIZ',
              'TRUE_FALSE',
              'MATCHING_PAIRS',
              'KNOWLEDGE_DEFENSE',
              'MONSTER_BRAWL',
            ],
          }
        : { type: 'string', format: 'date-time' },
  });
route(
  'post',
  '/account/email',
  'ADR0017: current password required, send 24h verification link; keep current verified email until redeem. 429 cooldown60s/3 requests per15m; 503 delivery unavailable.',
  object({
    email: { ...text, format: 'email', maxLength: 254 },
    currentPassword: { ...text, minLength: 1, maxLength: 200 },
  }),
);
route(
  'post',
  '/auth/password-reset/request',
  'Public, CSRF required. Same generic response for known/unknown/unverified accounts; sends to verified email only; 3 requests/15m,60s resend cooldown.',
  object({ identifier: { ...text, minLength: 1, maxLength: 254 } }),
  true,
);
route(
  'post',
  '/auth/password-reset/complete',
  'Public CSRF POST: one-use reset15m; revoke all sessions and tokens; no auto login.',
  object({
    token: { ...text, minLength: 64, maxLength: 64 },
    newPassword: { ...text, minLength: 12, maxLength: 72 },
    confirmation: { ...text, maxLength: 200 },
  }),
  true,
);
route(
  'post',
  '/auth/email/verify',
  'Public CSRF explicit POST, one-use verify24h; unique normalized email and revoke sessions/tokens.',
  object({ token: { ...text, minLength: 64, maxLength: 64 } }),
  true,
);
for (const endpoint of [
  '/account/email',
  '/auth/password-reset/request',
  '/auth/password-reset/complete',
  '/auth/email/verify',
])
  paths[endpoint].post.responses['429'] = rateLimited;
const spec = {
  openapi: '3.0.3',
  info: {
    title: 'GameGiaoDuc Learning Path + Teacher CMS API',
    version: '2.5.0-practice-history',
    description:
      'Implemented Classic, True/False, Matching and minimum Teacher CMS. ADR0002 cookie/CSRF on Windows/WebGL. Teacher own-content only; Admin global CMS and account/moderation operations under accepted ADR0009. ADR0008 accepted: Matching rulesv2 and per-pair accuracy; ADR0011 adds Student/Teacher self-registration and class-scoped learning content.',
  },
  servers: [{ url: '/api/v1' }],
  security: [{ sessionCookie: [] }],
  paths,
  components: {
    securitySchemes: {
      sessionCookie: {
        type: 'apiKey',
        in: 'cookie',
        name: 'gameduc.sid',
        description:
          'HttpOnly SameSite Strict; Secure production; idle30m absolute8h; POST requires CSRF',
      },
    },
    parameters: {
      Id: { name: 'id', in: 'path', required: true, schema: uuid },
      Csrf: {
        name: 'X-CSRF-Token',
        in: 'header',
        required: true,
        schema: { ...text, pattern: '^[a-f0-9]{64}$' },
      },
    },
    responses: {
      Error: {
        description:
          'error.code; optional error.details:string[]. 401 LOGIN_REQUIRED; 403 CSRF_INVALID/ORIGIN_DENIED/CMS_FORBIDDEN/CONTENT_FORBIDDEN; 409 DRAFT_VERSION_CONFLICT/ORDER_OR_REVISION_CONFLICT; 422 CONTENT_INVALID.',
        content: {
          'application/json': {
            schema: {
              type: 'object',
              properties: {
                error: { type: 'object', properties: { code: text, details: array(text) } },
              },
            },
          },
        },
      },
    },
    schemas: {
      Level: {
        type: 'object',
        properties: {
          id: uuid,
          topicId: uuid,
          unitId: uuid,
          levelRevisionId: uuid,
          title,
          description: text,
          order,
          gameMode: text,
          count: { type: 'integer' },
          seconds: { type: 'integer' },
          passPercent: { type: 'integer' },
          isUnlocked: { type: 'boolean' },
          completed: { type: 'boolean' },
          available: { type: 'boolean' },
          bestStars: { type: 'integer' },
          bestScore: { type: 'integer' },
          state: { ...text, enum: ['DISABLED', 'COMPLETED', 'CURRENT', 'LOCKED'] },
          reason: text,
        },
      },
      Result: {
        type: 'object',
        properties: {
          sessionId: uuid,
          levelId: uuid,
          status: text,
          score: { type: 'integer' },
          correctUnits: { type: 'integer' },
          totalUnits: { type: 'integer' },
          accuracy: { type: 'number' },
          stars: { type: 'integer' },
        },
      },
    },
  },
};
// Route coverage checks against the actual Express source, including CMS prefix.
for (const [file, prefix] of [
  ['src/app.ts', ''],
  ['src/account.ts', '/api/v1/account'],
  ['src/cms.ts', '/api/v1/cms'],
  ['src/path-drafts.ts', '/api/v1/cms'],
  ['src/admin.ts', '/api/v1/admin'],
  ['src/reporting.ts', '/api/v1/reports'],
  ['src/registration.ts', '/api/v1/auth/register'],
  ['src/classrooms.ts', '/api/v1/classrooms'],
  ['src/practice.ts', '/api/v1/practice'],
  ['src/my-sets.ts', '/api/v1/cms'],
]) {
  const source = fs.readFileSync(file, 'utf8');
  for (const m of source.matchAll(/(?:app|router)\.(get|post)\('([^']+)'/g)) {
    const actual = (prefix + m[2])
      .replace(/^\/api\/v1/, '')
      .replace(/:(\w+)/g, '{$1}')
      .replace(/\/$/, '');
    if (!actual.startsWith('/') || actual === '/') continue;
    if (!paths[actual]?.[m[1]]) throw Error('Undocumented route ' + m[1] + ' ' + actual);
  }
  for (const grouped of source.matchAll(/(?:app|router)\.(get|post)\(\[([^\]]+)\]/g)) {
    for (const [, routePath] of grouped[2].matchAll(/'([^']+)'/g)) {
      const actual = (prefix + routePath).replace(/^\/api\/v1/, '').replace(/:(\w+)/g, '{$1}');
      if (!paths[actual]?.[grouped[1]])
        throw Error('Undocumented grouped route ' + grouped[1] + ' ' + actual);
    }
  }
}
paths['/practice/reports'].get.description +=
  ' UX pilot: additive insights (learnerIds with stored answers, bySet completed-answer accuracy, difficultQuestions per revision with minimum5 completed samples). Same authorized/date-filtered latest5000 rows and truncated flag; repeats count separately; no answer keys.';
fs.writeFileSync(
  '../docs/architecture/openapi-learning-path.yaml',
  JSON.stringify(spec, null, 2) + '\n',
);
console.log(
  'OpenAPI JSON/YAML1.2 valid; actual Express route coverage verified: ' +
    Object.keys(paths).length +
    ' paths.',
);
