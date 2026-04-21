"use client";

import { useEffect, useState } from "react";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";

import {
  addUserToOrganization,
  checkUserExists,
  getOrganization,
  listOrganizationUsers,
  removeUserFromOrganization,
  transferOrganizationOwner,
} from "@/lib/api/organization";
import { usePartnerContext } from "@/lib/hooks/usePartnerContext";
import { usePermission } from "@/lib/hooks/usePermission";
import type { OrganizationMember, OrgWithOwner } from "@/lib/types/partner";
import { formatDate } from "@/lib/utils/format";
import {
  EmptyState,
  Field,
  InlineCode,
  LoadingBlock,
  Notice,
  Panel,
  PrimaryButton,
  SecondaryButton,
  TextInput,
} from "@/features/shared/ui";

const addMemberSchema = z.object({
  email: z.string().email("Enter a valid email address."),
});

export function OrganizationDetailPage({ orgId }: { orgId: string }) {
  const { session } = usePartnerContext();
  const canEdit = usePermission("organization:edit");
  const [organization, setOrganization] = useState<OrgWithOwner | null>(null);
  const [members, setMembers] = useState<OrganizationMember[]>([]);
  const [loading, setLoading] = useState(true);
  const partnerId = session.activePartnerId;

  const addMemberForm = useForm<z.infer<typeof addMemberSchema>>({
    resolver: zodResolver(addMemberSchema),
    defaultValues: { email: "" },
  });

  async function loadDetail() {
    if (!partnerId) {
      return;
    }

    try {
      setLoading(true);
      const [nextOrganization, nextMembers] = await Promise.all([
        getOrganization(partnerId, orgId),
        listOrganizationUsers(partnerId, orgId),
      ]);
      setOrganization(nextOrganization);
      setMembers(nextMembers);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to load organization detail.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadDetail();
  }, [partnerId, orgId]);

  const handleAddMember = addMemberForm.handleSubmit(async ({ email }) => {
    if (!partnerId) {
      return;
    }

    try {
      const user = await checkUserExists({ email, partnerId });
      await addUserToOrganization({ partnerId, orgId, userId: user.ownerId });
      toast.success(`Added ${email} to ${orgId}.`);
      addMemberForm.reset();
      await loadDetail();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to add member.");
    }
  });

  const handleRemove = async (userId: string) => {
    if (!partnerId || !window.confirm(`Remove ${userId} from ${orgId}?`)) {
      return;
    }

    try {
      await removeUserFromOrganization({ partnerId, orgId, userId });
      toast.success("Member removed.");
      await loadDetail();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to remove member.");
    }
  };

  const handleTransferOwner = async (userId: string) => {
    if (!partnerId || !window.confirm(`Transfer ownership to ${userId}?`)) {
      return;
    }

    try {
      await transferOrganizationOwner({ partnerId, orgId, newOwnerId: userId });
      toast.success("Ownership transferred.");
      await loadDetail();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to transfer ownership.");
    }
  };

  if (!partnerId) {
    return <Notice tone="warn">No active partner is available in the current session.</Notice>;
  }

  if (loading) {
    return <LoadingBlock label="Loading organization detail..." />;
  }

  if (!organization) {
    return (
      <EmptyState
        title="Organization not found"
        description="Confirm the orgId exists for the active partner in staging."
      />
    );
  }

  return (
    <div className="space-y-6">
      <Panel title={organization.name} description={`Organization detail for ${organization.orgId}`}>
        <dl className="grid gap-4 text-sm md:grid-cols-2 xl:grid-cols-4">
          <div>
            <dt className="text-zinc-500">Org ID</dt>
            <dd className="mt-1 font-medium text-zinc-900">
              <InlineCode value={organization.orgId} />
            </dd>
          </div>
          <div>
            <dt className="text-zinc-500">Status</dt>
            <dd className="mt-1 font-medium text-zinc-900">{organization.status}</dd>
          </div>
          <div>
            <dt className="text-zinc-500">Owner ID</dt>
            <dd className="mt-1 font-medium text-zinc-900">{organization.ownerId}</dd>
          </div>
          <div>
            <dt className="text-zinc-500">Created by</dt>
            <dd className="mt-1 font-medium text-zinc-900">{organization.createdBy}</dd>
          </div>
        </dl>
        {organization.description ? (
          <p className="mt-4 rounded-xl bg-zinc-50 px-4 py-3 text-sm text-zinc-600">
            {organization.description}
          </p>
        ) : null}
      </Panel>

      <Panel
        title="Members"
        description="Verifies list-members, add-member, remove-member, and transfer-owner flows."
      >
        {members.length === 0 ? (
          <EmptyState title="No members found" description="Try adding a user by email below." />
        ) : (
          <div className="space-y-3">
            {members.map((member) => (
              <div
                key={member.uuid}
                className="flex flex-col gap-3 rounded-xl border border-zinc-200 px-4 py-3 md:flex-row md:items-center md:justify-between"
              >
                <div>
                  <div className="font-medium text-zinc-900">{member.user?.email ?? member.userId}</div>
                  <div className="mt-1 text-xs text-zinc-500">
                    userId={member.userId} · joined {formatDate(member.joinedAt)}
                    {member.isOwner ? " · owner" : ""}
                  </div>
                </div>
                {canEdit ? (
                  <div className="flex gap-2">
                    {!member.isOwner ? (
                      <>
                        <SecondaryButton type="button" onClick={() => void handleTransferOwner(member.userId)}>
                          Transfer owner
                        </SecondaryButton>
                        <SecondaryButton type="button" onClick={() => void handleRemove(member.userId)}>
                          Remove
                        </SecondaryButton>
                      </>
                    ) : null}
                  </div>
                ) : null}
              </div>
            ))}
          </div>
        )}
      </Panel>

      {canEdit ? (
        <Panel
          title="Add member"
          description="This flow checks the user first via POST /partner/user/check-exist, then attaches the returned ownerId to the organization."
        >
          <form className="flex flex-col gap-4 md:flex-row" onSubmit={handleAddMember}>
            <div className="flex-1">
              <Field label="User email" error={addMemberForm.formState.errors.email?.message}>
                <TextInput invalid={Boolean(addMemberForm.formState.errors.email)} {...addMemberForm.register("email")} />
              </Field>
            </div>
            <div className="flex items-end">
              <PrimaryButton type="submit" loading={addMemberForm.formState.isSubmitting}>
                Add member
              </PrimaryButton>
            </div>
          </form>
        </Panel>
      ) : null}
    </div>
  );
}
