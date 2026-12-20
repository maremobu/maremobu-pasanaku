-- AlterTable
ALTER TABLE "Membership" ADD COLUMN     "ciGroupReviewedAt" TIMESTAMP(3),
ADD COLUMN     "ciGroupStatus" "CiStatus";

-- Las verificaciones de CI hechas por organizadores pasan a valer solo en sus grupos.
UPDATE "Membership" m SET "ciGroupStatus" = u."ciStatus", "ciGroupReviewedAt" = u."ciReviewedAt"
FROM "User" u, "User" r, "Group" g
WHERE m."userId" = u.id AND r.id = u."ciReviewedBy" AND r.role <> 'ADMIN'
  AND u."ciStatus" IN ('VERIFICADO', 'RECHAZADO')
  AND g.id = m."groupId" AND g."organizerId" = r.id;

UPDATE "User" u SET "ciStatus" = 'PENDIENTE', "ciReviewedAt" = NULL, "ciReviewedBy" = NULL
FROM "User" r
WHERE r.id = u."ciReviewedBy" AND r.role <> 'ADMIN' AND u."ciStatus" IN ('VERIFICADO', 'RECHAZADO');
