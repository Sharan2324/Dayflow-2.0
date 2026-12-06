-- AlterTable
ALTER TABLE `RecurringEvent` ADD COLUMN `seedKey` VARCHAR(120) NULL;

-- AlterTable
ALTER TABLE `RoutineBlock` ADD COLUMN `seedKey` VARCHAR(120) NULL,
    MODIFY `endMinute` INTEGER NULL;

-- CreateIndex
CREATE UNIQUE INDEX `RecurringEvent_userId_seedKey_key` ON `RecurringEvent`(`userId`, `seedKey`);

-- CreateIndex
CREATE UNIQUE INDEX `RoutineBlock_templateId_seedKey_key` ON `RoutineBlock`(`templateId`, `seedKey`);
