import type { Core } from '@strapi/strapi';

/**
 * In development, allow unauthenticated REST reads for the Next.js app.
 * In production, keep the Public role locked down and use STRAPI_TOKEN in Next.js instead.
 */
function enableDevPublicRead(
  permissions: Record<string, { controllers: Record<string, Record<string, { enabled: boolean }>> }>,
) {
  const on = (api: string, controller: string, actions: string[]) => {
    for (const action of actions) {
      const slot = permissions[api]?.controllers?.[controller]?.[action];
      if (slot) slot.enabled = true;
    }
  };

  on("api::article", "article", ["find", "findOne"]);
  on("api::author", "author", ["find", "findOne"]);
  on("api::category", "category", ["find", "findOne"]);
  on("api::tag", "tag", ["find", "findOne"]);
  on("api::site-setting", "site-setting", ["find"]);
  on("api::article-view", "article-view", ["find", "findOne"]);
}

export default {
  register(/* { strapi }: { strapi: Core.Strapi } */) {},

  async bootstrap({ strapi }: { strapi: Core.Strapi }) {
    if (process.env.NODE_ENV !== "development") return;

    const publicRole = await strapi.db.query("plugin::users-permissions.role").findOne({
      where: { type: "public" },
    });
    if (!publicRole) return;

    const roleService = strapi.plugin("users-permissions").service("role");
    const full = await roleService.findOne(publicRole.id);

    enableDevPublicRead(full.permissions as Parameters<typeof enableDevPublicRead>[0]);

    await roleService.updateRole(publicRole.id, {
      name: full.name,
      description: full.description,
      permissions: full.permissions,
    });

    strapi.log.info("Development: enabled Public API read access for content types (disable in production via token).");
  },
};
