import type { RoutineDayType, ScheduleItemType } from '../src/generated/prisma/enums';

type Activity = {
  seedKey: string;
  title: string;
  category: string;
  weekday: number;
  startMinute: number;
  endMinute: number;
  isFixed: boolean;
  skipsThirdSaturday?: boolean;
};

type Block = {
  seedKey: string;
  title: string;
  category: string;
  startMinute: number;
  endMinute: number | null;
  blockType: ScheduleItemType;
  sortOrder: number;
};

type SeedDelegate = { upsert(args: any): Promise<{ id: string }> };
export type SeedRoutineClient = {
  routineTemplate: SeedDelegate;
  routineBlock: SeedDelegate;
  recurringEvent: SeedDelegate;
};

export const weekdayActivities: Omit<Activity, 'weekday' | 'seedKey'>[] = [
  { title: 'Wake up', category: 'Personal', startMinute: 330, endMinute: 390, isFixed: true },
  { title: "Friend's PG visit and breakfast", category: 'Friends', startMinute: 390, endMinute: 420, isFixed: true },
  { title: 'Gym', category: 'Fitness', startMinute: 420, endMinute: 495, isFixed: true },
  { title: 'Preparation and breakfast', category: 'Personal', startMinute: 495, endMinute: 570, isFixed: true },
  { title: 'College', category: 'College', startMinute: 570, endMinute: 990, isFixed: true },
  { title: 'Evening personal time', category: 'Personal', startMinute: 990, endMinute: 1140, isFixed: false },
  { title: "Friend's PG visit", category: 'Friends', startMinute: 1140, endMinute: 1200, isFixed: true },
  { title: 'Dinner and return', category: 'Personal', startMinute: 1200, endMinute: 1320, isFixed: true },
];

export const saturdayActivities: Omit<Activity, 'weekday' | 'seedKey'>[] = [
  { title: 'College class', category: 'College', startMinute: 480, endMinute: 720, isFixed: true, skipsThirdSaturday: true },
  { title: 'Afternoon gym', category: 'Fitness', startMinute: 870, endMinute: 990, isFixed: true },
  { title: 'Flexible evening activities', category: 'Personal', startMinute: 1020, endMinute: 1260, isFixed: false },
];

function anchorBlock(seedKey: string, title: string, category: string, startMinute: number, blockType: ScheduleItemType, sortOrder: number): Block {
  return { seedKey, title, category, startMinute, endMinute: null, blockType, sortOrder };
}

export const routineSeeds: { dayType: RoutineDayType; name: string; blocks: Block[] }[] = [
  {
    dayType: 'WEEKDAY', name: 'Weekday routine',
    blocks: weekdayActivities.map((item, sortOrder) => ({
      seedKey: item.title.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      title: item.title, category: item.category, startMinute: item.startMinute,
      endMinute: item.endMinute, sortOrder,
      blockType: item.isFixed ? 'FIXED_EVENT' : 'FREE_TIME',
    })),
  },
  {
    dayType: 'SATURDAY', name: 'Saturday routine',
    blocks: saturdayActivities.map((item, sortOrder) => ({
      seedKey: item.title.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      title: item.title, category: item.category, startMinute: item.startMinute,
      endMinute: item.endMinute, sortOrder,
      blockType: item.isFixed ? 'FIXED_EVENT' : 'FREE_TIME',
    })),
  },
  {
    dayType: 'THIRD_SATURDAY_HOLIDAY', name: 'Third Saturday holiday routine',
    blocks: [
      anchorBlock('slow-morning', 'Slow morning and breakfast', 'Personal', 450, 'BREAK', 0),
      anchorBlock('optional-study', 'Optional study or reading', 'Academics', 540, 'TASK', 1),
      anchorBlock('free-time', 'Free time', 'Personal', 660, 'FREE_TIME', 2),
      anchorBlock('lunch-rest', 'Lunch and rest', 'Personal', 780, 'BREAK', 3),
      anchorBlock('gym-available', 'Gym available', 'Fitness', 870, 'FREE_TIME', 4),
      anchorBlock('shower-recharge', 'Shower and recharge', 'Personal', 975, 'BREAK', 5),
      anchorBlock('friends-flexible', 'Friends, outing or gaming', 'Friends', 1020, 'FREE_TIME', 6),
      anchorBlock('dinner', 'Dinner', 'Personal', 1200, 'BREAK', 7),
    ],
  },
  {
    dayType: 'SUNDAY', name: 'Sunday routine',
    blocks: [
      anchorBlock('slow-morning', 'Slow morning and breakfast', 'Personal', 420, 'BREAK', 0),
      anchorBlock('optional-study', 'Optional light study', 'Academics', 540, 'TASK', 1),
      anchorBlock('free-time', 'Free time', 'Personal', 660, 'FREE_TIME', 2),
      anchorBlock('lunch-rest', 'Lunch and rest', 'Personal', 780, 'BREAK', 3),
      anchorBlock('hobbies', 'Hobbies, gaming or reading', 'Personal', 900, 'FREE_TIME', 4),
      anchorBlock('friends-flexible', 'Friends and outing', 'Friends', 1080, 'FREE_TIME', 5),
      anchorBlock('dinner-prepare', 'Dinner and prepare for the week', 'Personal', 1230, 'BREAK', 6),
    ],
  },
];

export async function seedRoutineTemplates(client: SeedRoutineClient, userId: string) {
  for (const routine of routineSeeds) {
    const template = await client.routineTemplate.upsert({
      where: { userId_dayType: { userId, dayType: routine.dayType } },
      update: {},
      create: { userId, dayType: routine.dayType, name: routine.name },
    });
    for (const block of routine.blocks) {
      const { seedKey, ...data } = block;
      await client.routineBlock.upsert({
        where: { templateId_seedKey: { templateId: template.id, seedKey } },
        update: data,
        create: { templateId: template.id, seedKey, ...data },
      });
    }
  }
}

export async function seedRecurringEvents(client: SeedRoutineClient, userId: string) {
  const activities: Activity[] = [
    ...weekdayActivities.flatMap((activity) => [1, 2, 3, 4, 5].map((weekday) => ({
      ...activity, weekday, seedKey: `weekday-${weekday}-${activity.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
    }))),
    ...saturdayActivities.map((activity) => ({
      ...activity, weekday: 6, seedKey: `saturday-${activity.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
    })),
  ];

  for (const event of activities) {
    const { seedKey, ...data } = event;
    await client.recurringEvent.upsert({
      where: { userId_seedKey: { userId, seedKey } },
      update: data,
      create: { userId, seedKey, ...data },
    });
  }
}
