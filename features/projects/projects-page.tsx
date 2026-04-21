"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";

import { listOrganizations } from "@/lib/api/organization";
import { createProject, deleteProject, listProjects, updateProject } from "@/lib/api/project";
import { usePartnerContext } from "@/lib/hooks/usePartnerContext";
import { usePermission } from "@/lib/hooks/usePermission";
import type { OrgWithOwner, Project } from "@/lib/types/partner";
import { parseJsonInput, stringifyJson } from "@/lib/utils/parsing";
import {
  EmptyState,
  Field,
  InlineCode,
  LoadingBlock,
  Panel,
  PrimaryButton,
  SecondaryButton,
  SelectInput,
  TextArea,
  TextInput,
} from "@/features/shared/ui";

const projectSchema = z.object({
  name: z.string().min(1, "Name is required."),
  orgId: z.string().min(1, "Organization is required."),
  authorizedServices: z.string().optional(),
});

const editProjectSchema = z.object({
  name: z.string().min(1, "Name is required."),
  needVerifyEmail: z.boolean().optional(),
  authorizedServices: z.string().optional(),
});

type CreateProjectValues = z.infer<typeof projectSchema>;
type EditProjectValues = z.infer<typeof editProjectSchema>;

export function ProjectsPage() {
  const { session } = usePartnerContext();
  const canEdit = usePermission("projectMgmt:edit");
  const partnerId = session.activePartnerId;
  const [projects, setProjects] = useState<Project[]>([]);
  const [organizations, setOrganizations] = useState<OrgWithOwner[]>([]);
  const [selectedOrgId, setSelectedOrgId] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<Project | null>(null);

  const createForm = useForm<CreateProjectValues>({
    resolver: zodResolver(projectSchema),
    defaultValues: { name: "", orgId: "", authorizedServices: "[]" },
  });

  const editForm = useForm<EditProjectValues>({
    resolver: zodResolver(editProjectSchema),
    defaultValues: { name: "", needVerifyEmail: true, authorizedServices: "[]" },
  });

  const visibleProjects = useMemo(() => {
    if (!selectedOrgId) {
      return projects;
    }

    return projects.filter((project) => project.orgId === selectedOrgId);
  }, [projects, selectedOrgId]);

  async function loadProjects() {
    if (!partnerId) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      const [nextOrganizations, nextProjects] = await Promise.all([
        listOrganizations(partnerId),
        listProjects(partnerId, selectedOrgId || undefined),
      ]);
      setOrganizations(nextOrganizations);
      setProjects(nextProjects);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to load projects.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadProjects();
  }, [partnerId, selectedOrgId]);

  const handleCreate = createForm.handleSubmit(async (values) => {
    if (!partnerId) {
      return;
    }

    try {
      await createProject({
        partnerId,
        orgId: values.orgId,
        name: values.name,
        authorizedServices: parseJsonInput(values.authorizedServices || "[]", []),
      });
      toast.success("Project created.");
      createForm.reset({ name: "", orgId: values.orgId, authorizedServices: "[]" });
      await loadProjects();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to create project.");
    }
  });

  const startEditing = (project: Project) => {
    setEditing(project);
    editForm.reset({
      name: project.name,
      needVerifyEmail: project.needVerifyEmail,
      authorizedServices: stringifyJson(project.authorizedServices ?? []),
    });
  };

  const handleEdit = editForm.handleSubmit(async (values) => {
    if (!partnerId || !editing) {
      return;
    }

    try {
      await updateProject(partnerId, editing.uuid, {
        name: values.name,
        needVerifyEmail: values.needVerifyEmail,
        authorizedServices: parseJsonInput(values.authorizedServices || "[]", []),
      });
      toast.success("Project updated.");
      setEditing(null);
      await loadProjects();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to update project.");
    }
  });

  const handleDelete = async (projectId: string) => {
    if (!partnerId || !window.confirm(`Delete project ${projectId}?`)) {
      return;
    }

    try {
      await deleteProject(partnerId, projectId);
      toast.success("Project deleted.");
      await loadProjects();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to delete project.");
    }
  };

  return (
    <div className="space-y-6">
      <Panel title="Projects" description="Lists projects and validates create/update/delete flows.">
        <div className="mb-4 max-w-sm">
          <Field label="Filter by organization">
            <SelectInput value={selectedOrgId} onChange={(event) => setSelectedOrgId(event.target.value)}>
              <option value="">All organizations</option>
              {organizations.map((organization) => (
                <option key={organization.uuid} value={organization.orgId}>
                  {organization.name}
                </option>
              ))}
            </SelectInput>
          </Field>
        </div>

        {loading ? (
          <LoadingBlock label="Loading projects..." />
        ) : visibleProjects.length === 0 ? (
          <EmptyState title="No projects found" description="Create one below or clear the current organization filter." />
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead>
                <tr className="border-b border-zinc-200 text-zinc-500">
                  <th className="pb-3 pr-4 font-medium">Name</th>
                  <th className="pb-3 pr-4 font-medium">Project ID</th>
                  <th className="pb-3 pr-4 font-medium">Org ID</th>
                  <th className="pb-3 pr-4 font-medium">Need verify email</th>
                  <th className="pb-3 pr-4 font-medium">Services</th>
                  <th className="pb-3 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {visibleProjects.map((project) => (
                  <tr key={project.uuid} className="border-b border-zinc-100 align-top">
                    <td className="py-3 pr-4 font-medium text-zinc-900">{project.name}</td>
                    <td className="py-3 pr-4 text-zinc-600">
                      <InlineCode value={project.uuid} />
                    </td>
                    <td className="py-3 pr-4 text-zinc-600">{project.orgId ?? "—"}</td>
                    <td className="py-3 pr-4 text-zinc-600">{project.needVerifyEmail ? "Yes" : "No"}</td>
                    <td className="py-3 pr-4 text-zinc-600">{project.authorizedServices?.length ?? 0}</td>
                    <td className="py-3 text-right">
                      <div className="flex justify-end gap-2">
                        <Link
                          href={`/projects/${project.uuid}`}
                          className="inline-flex h-10 items-center justify-center rounded-xl border border-zinc-300 px-3 text-sm font-medium text-zinc-700 hover:bg-zinc-50"
                        >
                          Detail
                        </Link>
                        {canEdit ? (
                          <>
                            <SecondaryButton type="button" onClick={() => startEditing(project)}>
                              Edit
                            </SecondaryButton>
                            <SecondaryButton type="button" onClick={() => void handleDelete(project.uuid)}>
                              Delete
                            </SecondaryButton>
                          </>
                        ) : null}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      {canEdit ? (
        <Panel title="Create project" description="POST /partner/project/create">
          <form className="grid gap-4 md:grid-cols-2" onSubmit={handleCreate}>
            <Field label="Project name" error={createForm.formState.errors.name?.message}>
              <TextInput invalid={Boolean(createForm.formState.errors.name)} {...createForm.register("name")} />
            </Field>
            <Field label="Organization" error={createForm.formState.errors.orgId?.message}>
              <SelectInput invalid={Boolean(createForm.formState.errors.orgId)} {...createForm.register("orgId")}>
                <option value="">Select an organization</option>
                {organizations.map((organization) => (
                  <option key={organization.uuid} value={organization.orgId}>
                    {organization.name}
                  </option>
                ))}
              </SelectInput>
            </Field>
            <div className="md:col-span-2">
              <Field label="authorizedServices JSON" hint="The backend only types this as object[]; keep the payload explicit.">
                <TextArea rows={8} {...createForm.register("authorizedServices")} />
              </Field>
            </div>
            <div className="md:col-span-2">
              <PrimaryButton type="submit" loading={createForm.formState.isSubmitting}>
                Create project
              </PrimaryButton>
            </div>
          </form>
        </Panel>
      ) : null}

      {editing ? (
        <Panel title={`Edit ${editing.name}`} description="POST /partner/project/edit/:partnerId/:projectId">
          <form className="grid gap-4 md:grid-cols-2" onSubmit={handleEdit}>
            <Field label="Project UUID">
              <TextInput readOnly value={editing.uuid} />
            </Field>
            <Field label="Name" error={editForm.formState.errors.name?.message}>
              <TextInput invalid={Boolean(editForm.formState.errors.name)} {...editForm.register("name")} />
            </Field>
            <label className="inline-flex items-center gap-3 text-sm text-zinc-700 md:col-span-2">
              <input type="checkbox" className="h-4 w-4 rounded border-zinc-300" {...editForm.register("needVerifyEmail")} />
              Require email verification for login
            </label>
            <div className="md:col-span-2">
              <Field label="authorizedServices JSON">
                <TextArea rows={8} {...editForm.register("authorizedServices")} />
              </Field>
            </div>
            <div className="md:col-span-2 flex gap-2">
              <PrimaryButton type="submit" loading={editForm.formState.isSubmitting}>
                Save changes
              </PrimaryButton>
              <SecondaryButton type="button" onClick={() => setEditing(null)}>
                Cancel
              </SecondaryButton>
            </div>
          </form>
        </Panel>
      ) : null}
    </div>
  );
}
