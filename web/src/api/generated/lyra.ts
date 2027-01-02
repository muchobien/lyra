import {
  useMutation,
  useQuery
} from '@tanstack/react-query';
import type {
  DataTag,
  DefinedInitialDataOptions,
  DefinedUseQueryResult,
  MutationFunction,
  QueryClient,
  QueryFunction,
  QueryKey,
  UndefinedInitialDataOptions,
  UseMutationOptions,
  UseMutationResult,
  UseQueryOptions,
  UseQueryResult
} from '@tanstack/react-query';

import type {
  AddArtifactVersionParams,
  AddPasskeyRequest,
  AnswerMessageRequest,
  Artifact,
  ArtifactComment,
  ArtifactCommentRequest,
  ArtifactCommentWrite,
  ArtifactDocument,
  ArtifactMessageTerms,
  ArtifactWrite,
  AssetWrite,
  Attachment,
  BeginPasskeyRequest,
  BlameResponse,
  BlobResponse,
  BranchView,
  BuildInfo,
  ChallengePasskeyRequest,
  ChatReport,
  ClaimRequest,
  CommentRequest,
  CommentWrite,
  Commit,
  CommitWorkspace,
  CompareRefsParams,
  CompareView,
  CompareWorkspace,
  CreateIssueRequest,
  CreateKeyRequest,
  CreateLabelRequest,
  CreateOwnerRequest,
  CreatePullRequest,
  CreateReleaseRequest,
  CreateRepoRequest,
  CreateTokenRequest,
  DeleteArtifactDocumentParams,
  DeleteBranchParams,
  DeleteReleaseParams,
  DeleteRuleParams,
  DeletedID,
  DeletedIDWithEvent,
  DeletedName,
  DeletedWithEvent,
  DispatchRequest,
  DocumentRequest,
  EditArtifactRequest,
  EditItemRequest,
  EditReleaseRequest,
  EditRepoRequest,
  ErrorBody,
  Event,
  FileChange,
  GetCompareDiffParams,
  GetCompareWorkspaceParams,
  GetJobLogsParams,
  GetRepositoryBlameParams,
  GetRepositoryBlobParams,
  GetRepositoryRawFileParams,
  GetRepositoryTreeParams,
  Image,
  ImportArtifactVersionParams,
  Item,
  ItemView,
  ItemWorkspace,
  ItemWrite,
  Key,
  Label,
  LabelWrite,
  ListArtifactDocumentsParams,
  ListArtifactsParams,
  ListCommitsParams,
  ListEventsParams,
  ListIssuesParams,
  ListPullsParams,
  ListRepositoryFilesParams,
  ListRunsParams,
  ListWorkflowsParams,
  Machine,
  MarkdownRequest,
  MeView,
  MergeRequest,
  MessageTerms,
  NameRequest,
  OwnerGroup,
  OwnerWrite,
  Passkey,
  PasskeyOptions,
  PreviewReleaseNotesParams,
  PublishArtifactParams,
  Pull,
  PullPatch,
  PullView,
  PullWrite,
  PushDevice,
  PushKey,
  ReadOnlyRequest,
  RegistryCollected,
  Release,
  ReleaseClaimParams,
  ReleaseDeleted,
  ReleaseNotes,
  ReleaseWrite,
  RenderedMarkdown,
  RenewClaimRequest,
  RepoSummary,
  RepoView,
  ReportMachineRequest,
  RerunRunParams,
  ReviewRequest,
  ReviewTerms,
  ReviewWrite,
  RevokedID,
  Rule,
  RuleWrite,
  Run,
  RunArtifact,
  RunCancelled,
  RunWrite,
  RunnerCreated,
  RunnerToken,
  RunnerTokenCreated,
  RunnerView,
  SavePushDeviceRequest,
  Secret,
  SecretSet,
  SetRuleRequest,
  SetUpstreamRequest,
  SignedRequest,
  SigningKeyView,
  StackMergeRequest,
  StackMergeResult,
  StackPull,
  StartTerms,
  StatusView,
  StorageCheck,
  Tag,
  Token,
  TokenCreated,
  TreeResponse,
  UploadAssetParams,
  UploadAttachmentParams,
  Upstream,
  UpstreamSync,
  UpstreamWrite,
  ValueRequest,
  Variable,
  VariableSet,
  WorkflowWorkspace
} from './models.ts';

import { orvalFetch } from '../transport.ts';
import type { ErrorType } from '../transport.ts';


type SecondParameter<T extends (...args: never) => unknown> = Parameters<T>[1];



const withQueryKey = <T extends object, K>(query: T, queryKey: K): T & { queryKey: K } => {
  const result = { queryKey } as T & { queryKey: K };
  for (const key of Object.keys(query)) {
    // The explicit queryKey always wins, matching the previous
    // `{ ...query, queryKey }` spread where it was set last.
    if (key === 'queryKey') continue;
    Object.defineProperty(result, key, {
      enumerable: true,
      configurable: true,
      get: () => (query as Record<string, unknown>)[key],
    });
  }
  return result;
};

export const getSetReadOnlyUrl = () => {




  return `/api/admin/readonly`
}

/**
 * Scope: admin, unrestricted. The mode lives in memory, so a restart turns it off.
 * @summary Turn read-only mode on or off
 */
export const setReadOnly = async (readOnlyRequest: ReadOnlyRequest, options?: Parameters<typeof orvalFetch>[1]): Promise<StatusView> => {

    const getHeaders = (h?: NonNullable<RequestInit['headers']>): Record<string, string | readonly string[]> => {
    if (!h) return {};
    if (h instanceof Headers) return Object.fromEntries(h.entries());
    if (Symbol.iterator in h) {
      return Object.fromEntries(
        Array.from(h as Iterable<Iterable<string>>, (entry) => Array.from(entry) as [string, string]),
      );
    }
    const headers: Record<string, string | readonly string[]> = {};
    for (const [name, value] of Object.entries<string | readonly string[] | undefined>(h)) {
      if (value !== undefined) headers[name] = value;
    }
    return headers;
  };
return orvalFetch<StatusView>(getSetReadOnlyUrl(),
  {
    ...options,
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...getHeaders(options?.headers) },
    body: JSON.stringify(readOnlyRequest)
  }
);}





export const getSetReadOnlyMutationKey = () => ['setReadOnly'] as const;

export const getSetReadOnlyMutationOptions = <TError = ErrorType<ErrorBody>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof setReadOnly>>, TError,SetReadOnlyMutationVariables, TContext>, request?: SecondParameter<typeof orvalFetch>}
): UseMutationOptions<Awaited<ReturnType<typeof setReadOnly>>, TError,SetReadOnlyMutationVariables, TContext> => {

const mutationKey = getSetReadOnlyMutationKey();
const {mutation: mutationOptions, request: requestOptions} = options ?
      options.mutation && 'mutationKey' in options.mutation && options.mutation.mutationKey ?
      options
      : {...options, mutation: {...options.mutation, mutationKey}}
      : {mutation: { mutationKey, }, request: undefined};




      const mutationFn: MutationFunction<Awaited<ReturnType<typeof setReadOnly>>, SetReadOnlyMutationVariables> = (props) => {
          const {data} = props ?? {};

          return  setReadOnly(data,requestOptions)
        }






  return  { mutationFn, ...mutationOptions }}

    export type SetReadOnlyMutationResult = NonNullable<Awaited<ReturnType<typeof setReadOnly>>>
    export type SetReadOnlyMutationBody = ReadOnlyRequest
    export type SetReadOnlyMutationError = ErrorType<ErrorBody>
    export type SetReadOnlyMutationVariables = {data: ReadOnlyRequest}

    /**
 * Scope: admin, unrestricted. The mode lives in memory, so a restart turns it off.
 * @summary Turn read-only mode on or off
 */
export const useSetReadOnly = <TError = ErrorType<ErrorBody>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof setReadOnly>>, TError,SetReadOnlyMutationVariables, TContext>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient): UseMutationResult<
        Awaited<ReturnType<typeof setReadOnly>>,
        TError,
        SetReadOnlyMutationVariables,
        TContext
      > => {
      return useMutation(getSetReadOnlyMutationOptions(options), queryClient);
    }

export const getCollectRegistryUrl = () => {




  return `/api/admin/registry-gc`
}

/**
 * Scope: admin, unrestricted. Lyra is read-only while it runs.
 * @summary Delete registry layers and manifests no tag refers to
 */
export const collectRegistry = async ( options?: Parameters<typeof orvalFetch>[1]): Promise<RegistryCollected> => {

  return orvalFetch<RegistryCollected>(getCollectRegistryUrl(),
  {
    ...options,
    method: 'POST'


  }
);}





export const getCollectRegistryMutationKey = () => ['collectRegistry'] as const;

export const getCollectRegistryMutationOptions = <TError = ErrorType<ErrorBody>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof collectRegistry>>, TError,void, TContext>, request?: SecondParameter<typeof orvalFetch>}
): UseMutationOptions<Awaited<ReturnType<typeof collectRegistry>>, TError,void, TContext> => {

const mutationKey = getCollectRegistryMutationKey();
const {mutation: mutationOptions, request: requestOptions} = options ?
      options.mutation && 'mutationKey' in options.mutation && options.mutation.mutationKey ?
      options
      : {...options, mutation: {...options.mutation, mutationKey}}
      : {mutation: { mutationKey, }, request: undefined};




      const mutationFn: MutationFunction<Awaited<ReturnType<typeof collectRegistry>>, void> = () => {


          return  collectRegistry(requestOptions)
        }






  return  { mutationFn, ...mutationOptions }}

    export type CollectRegistryMutationResult = NonNullable<Awaited<ReturnType<typeof collectRegistry>>>

    export type CollectRegistryMutationError = ErrorType<ErrorBody>


    /**
 * Scope: admin, unrestricted. Lyra is read-only while it runs.
 * @summary Delete registry layers and manifests no tag refers to
 */
export const useCollectRegistry = <TError = ErrorType<ErrorBody>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof collectRegistry>>, TError,void, TContext>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient): UseMutationResult<
        Awaited<ReturnType<typeof collectRegistry>>,
        TError,
        void,
        TContext
      > => {
      return useMutation(getCollectRegistryMutationOptions(options), queryClient);
    }

export const getGetStatusUrl = () => {




  return `/api/admin/status`
}

/**
 * Scope: admin, unrestricted.
 * @summary Read-only mode and the last backup
 */
export const getStatus = async ( options?: Parameters<typeof orvalFetch>[1]): Promise<StatusView> => {

  return orvalFetch<StatusView>(getGetStatusUrl(),
  {
    ...options,
    method: 'GET'


  }
);}





export const getGetStatusQueryKey = () => {
    return [
    `/api/admin/status`
    ] as const;
    }


export const getGetStatusQueryOptions = <TData = Awaited<ReturnType<typeof getStatus>>, TError = ErrorType<ErrorBody>>( options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof getStatus>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
) => {

const {query: queryOptions, request: requestOptions} = options ?? {};

  const queryKey =  queryOptions?.queryKey ?? getGetStatusQueryKey();



    const queryFn: QueryFunction<Awaited<ReturnType<typeof getStatus>>> = ({ signal }) => getStatus({ signal, ...requestOptions });





   return  { queryKey, queryFn, ...queryOptions} as UseQueryOptions<Awaited<ReturnType<typeof getStatus>>, TError, TData> & { queryKey: DataTag<QueryKey, TData, TError> }
}

export type GetStatusQueryResult = NonNullable<Awaited<ReturnType<typeof getStatus>>>
export type GetStatusQueryError = ErrorType<ErrorBody>


/**
 * Scope: admin, unrestricted.
 * @summary Read-only mode and the last backup
 */
export function useGetStatus<TData = Awaited<ReturnType<typeof getStatus>>, TError = ErrorType<ErrorBody>>(
  options: { query:Partial<UseQueryOptions<Awaited<ReturnType<typeof getStatus>>, TError, TData>> & Pick<
        DefinedInitialDataOptions<
          Awaited<ReturnType<typeof getStatus>>,
          TError,
          Awaited<ReturnType<typeof getStatus>>
        > , 'initialData'
      >, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  DefinedUseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: admin, unrestricted.
 * @summary Read-only mode and the last backup
 */
export function useGetStatus<TData = Awaited<ReturnType<typeof getStatus>>, TError = ErrorType<ErrorBody>>(
  options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof getStatus>>, TError, TData>> & Pick<
        UndefinedInitialDataOptions<
          Awaited<ReturnType<typeof getStatus>>,
          TError,
          Awaited<ReturnType<typeof getStatus>>
        > , 'initialData'
      >, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: admin, unrestricted.
 * @summary Read-only mode and the last backup
 */
export function useGetStatus<TData = Awaited<ReturnType<typeof getStatus>>, TError = ErrorType<ErrorBody>>(
  options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof getStatus>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: admin, unrestricted.
 * @summary Read-only mode and the last backup
 */
export function useGetStatus<TData = Awaited<ReturnType<typeof getStatus>>, TError = ErrorType<ErrorBody>>(
  options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof getStatus>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
 ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> } {

  const queryOptions = getGetStatusQueryOptions(options)

  const query = useQuery(queryOptions, queryClient) as  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> };

  return withQueryKey(query, queryOptions.queryKey);
}







export const getCheckStorageUrl = () => {




  return `/api/admin/storage-check`
}

/**
 * Scope: admin, unrestricted.
 * @summary Stored files the database refers to but storage lacks
 */
export const checkStorage = async ( options?: Parameters<typeof orvalFetch>[1]): Promise<StorageCheck> => {

  return orvalFetch<StorageCheck>(getCheckStorageUrl(),
  {
    ...options,
    method: 'GET'


  }
);}





export const getCheckStorageQueryKey = () => {
    return [
    `/api/admin/storage-check`
    ] as const;
    }


export const getCheckStorageQueryOptions = <TData = Awaited<ReturnType<typeof checkStorage>>, TError = ErrorType<ErrorBody>>( options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof checkStorage>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
) => {

const {query: queryOptions, request: requestOptions} = options ?? {};

  const queryKey =  queryOptions?.queryKey ?? getCheckStorageQueryKey();



    const queryFn: QueryFunction<Awaited<ReturnType<typeof checkStorage>>> = ({ signal }) => checkStorage({ signal, ...requestOptions });





   return  { queryKey, queryFn, ...queryOptions} as UseQueryOptions<Awaited<ReturnType<typeof checkStorage>>, TError, TData> & { queryKey: DataTag<QueryKey, TData, TError> }
}

export type CheckStorageQueryResult = NonNullable<Awaited<ReturnType<typeof checkStorage>>>
export type CheckStorageQueryError = ErrorType<ErrorBody>


/**
 * Scope: admin, unrestricted.
 * @summary Stored files the database refers to but storage lacks
 */
export function useCheckStorage<TData = Awaited<ReturnType<typeof checkStorage>>, TError = ErrorType<ErrorBody>>(
  options: { query:Partial<UseQueryOptions<Awaited<ReturnType<typeof checkStorage>>, TError, TData>> & Pick<
        DefinedInitialDataOptions<
          Awaited<ReturnType<typeof checkStorage>>,
          TError,
          Awaited<ReturnType<typeof checkStorage>>
        > , 'initialData'
      >, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  DefinedUseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: admin, unrestricted.
 * @summary Stored files the database refers to but storage lacks
 */
export function useCheckStorage<TData = Awaited<ReturnType<typeof checkStorage>>, TError = ErrorType<ErrorBody>>(
  options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof checkStorage>>, TError, TData>> & Pick<
        UndefinedInitialDataOptions<
          Awaited<ReturnType<typeof checkStorage>>,
          TError,
          Awaited<ReturnType<typeof checkStorage>>
        > , 'initialData'
      >, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: admin, unrestricted.
 * @summary Stored files the database refers to but storage lacks
 */
export function useCheckStorage<TData = Awaited<ReturnType<typeof checkStorage>>, TError = ErrorType<ErrorBody>>(
  options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof checkStorage>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: admin, unrestricted.
 * @summary Stored files the database refers to but storage lacks
 */
export function useCheckStorage<TData = Awaited<ReturnType<typeof checkStorage>>, TError = ErrorType<ErrorBody>>(
  options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof checkStorage>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
 ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> } {

  const queryOptions = getCheckStorageQueryOptions(options)

  const query = useQuery(queryOptions, queryClient) as  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> };

  return withQueryKey(query, queryOptions.queryKey);
}







export const getListArtifactsUrl = (params?: ListArtifactsParams,) => {
  const normalizedParams = new URLSearchParams();

  Object.entries(params || {}).forEach(([key, value]) => {

    if (value !== undefined) {
      normalizedParams.append(key, value === null ? 'null' : String(value))
    }
  });

  const stringifiedParams = normalizedParams.toString();

  return stringifiedParams.length > 0 ? `/api/artifacts?${stringifiedParams}` : `/api/artifacts`
}

/**
 * Scope: read. Artifacts outside a repository are listed only for unrestricted tokens.
 * @summary List artifacts, pinned ones first, then the most recently updated
 */
export const listArtifacts = async (params?: ListArtifactsParams, options?: Parameters<typeof orvalFetch>[1]): Promise<Artifact[]> => {

  return orvalFetch<Artifact[]>(getListArtifactsUrl(params),
  {
    ...options,
    method: 'GET'


  }
);}





export const getListArtifactsQueryKey = (params?: ListArtifactsParams,) => {
    return [
    `/api/artifacts`, ...(params ? [params] : [])
    ] as const;
    }


export const getListArtifactsQueryOptions = <TData = Awaited<ReturnType<typeof listArtifacts>>, TError = ErrorType<ErrorBody>>(params?: ListArtifactsParams, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof listArtifacts>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
) => {

const {query: queryOptions, request: requestOptions} = options ?? {};

  const queryKey =  queryOptions?.queryKey ?? getListArtifactsQueryKey(params);



    const queryFn: QueryFunction<Awaited<ReturnType<typeof listArtifacts>>> = ({ signal }) => listArtifacts(params, { signal, ...requestOptions });





   return  { queryKey, queryFn, ...queryOptions} as UseQueryOptions<Awaited<ReturnType<typeof listArtifacts>>, TError, TData> & { queryKey: DataTag<QueryKey, TData, TError> }
}

export type ListArtifactsQueryResult = NonNullable<Awaited<ReturnType<typeof listArtifacts>>>
export type ListArtifactsQueryError = ErrorType<ErrorBody>


/**
 * Scope: read. Artifacts outside a repository are listed only for unrestricted tokens.
 * @summary List artifacts, pinned ones first, then the most recently updated
 */
export function useListArtifacts<TData = Awaited<ReturnType<typeof listArtifacts>>, TError = ErrorType<ErrorBody>>(
 params: undefined |  ListArtifactsParams, options: { query:Partial<UseQueryOptions<Awaited<ReturnType<typeof listArtifacts>>, TError, TData>> & Pick<
        DefinedInitialDataOptions<
          Awaited<ReturnType<typeof listArtifacts>>,
          TError,
          Awaited<ReturnType<typeof listArtifacts>>
        > , 'initialData'
      >, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  DefinedUseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: read. Artifacts outside a repository are listed only for unrestricted tokens.
 * @summary List artifacts, pinned ones first, then the most recently updated
 */
export function useListArtifacts<TData = Awaited<ReturnType<typeof listArtifacts>>, TError = ErrorType<ErrorBody>>(
 params?: ListArtifactsParams, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof listArtifacts>>, TError, TData>> & Pick<
        UndefinedInitialDataOptions<
          Awaited<ReturnType<typeof listArtifacts>>,
          TError,
          Awaited<ReturnType<typeof listArtifacts>>
        > , 'initialData'
      >, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: read. Artifacts outside a repository are listed only for unrestricted tokens.
 * @summary List artifacts, pinned ones first, then the most recently updated
 */
export function useListArtifacts<TData = Awaited<ReturnType<typeof listArtifacts>>, TError = ErrorType<ErrorBody>>(
 params?: ListArtifactsParams, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof listArtifacts>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: read. Artifacts outside a repository are listed only for unrestricted tokens.
 * @summary List artifacts, pinned ones first, then the most recently updated
 */
export function useListArtifacts<TData = Awaited<ReturnType<typeof listArtifacts>>, TError = ErrorType<ErrorBody>>(
 params?: ListArtifactsParams, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof listArtifacts>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
 ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> } {

  const queryOptions = getListArtifactsQueryOptions(params,options)

  const query = useQuery(queryOptions, queryClient) as  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> };

  return withQueryKey(query, queryOptions.queryKey);
}







export const getPublishArtifactUrl = (params?: PublishArtifactParams,) => {
  const normalizedParams = new URLSearchParams();

  Object.entries(params || {}).forEach(([key, value]) => {

    if (value !== undefined) {
      normalizedParams.append(key, value === null ? 'null' : String(value))
    }
  });

  const stringifiedParams = normalizedParams.toString();

  return stringifiedParams.length > 0 ? `/api/artifacts?${stringifiedParams}` : `/api/artifacts`
}

/**
 * Scope: write; unrestricted without a repository. The request body is an HTML page, or a gzipped tar with index.html at its root, of at most 100 MiB unpacked.
 * @summary Publish an artifact
 */
export const publishArtifact = async (publishArtifactBody: Blob | string,
    params?: PublishArtifactParams, options?: Parameters<typeof orvalFetch>[1]): Promise<ArtifactWrite> => {

  return orvalFetch<ArtifactWrite>(getPublishArtifactUrl(params),
  {
    ...options,
    method: 'POST'
    ,
    body: publishArtifactBody
  }
);}





export const getPublishArtifactMutationKey = () => ['publishArtifact'] as const;

export const getPublishArtifactMutationOptions = <TError = ErrorType<ErrorBody>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof publishArtifact>>, TError,PublishArtifactMutationVariables, TContext>, request?: SecondParameter<typeof orvalFetch>}
): UseMutationOptions<Awaited<ReturnType<typeof publishArtifact>>, TError,PublishArtifactMutationVariables, TContext> => {

const mutationKey = getPublishArtifactMutationKey();
const {mutation: mutationOptions, request: requestOptions} = options ?
      options.mutation && 'mutationKey' in options.mutation && options.mutation.mutationKey ?
      options
      : {...options, mutation: {...options.mutation, mutationKey}}
      : {mutation: { mutationKey, }, request: undefined};




      const mutationFn: MutationFunction<Awaited<ReturnType<typeof publishArtifact>>, PublishArtifactMutationVariables> = (props) => {
          const {data,params} = props ?? {};

          return  publishArtifact(data,params,requestOptions)
        }






  return  { mutationFn, ...mutationOptions }}

    export type PublishArtifactMutationResult = NonNullable<Awaited<ReturnType<typeof publishArtifact>>>
    export type PublishArtifactMutationBody = Blob | string
    export type PublishArtifactMutationError = ErrorType<ErrorBody>
    export type PublishArtifactMutationVariables = {data: Blob | string;params?: PublishArtifactParams}

    /**
 * Scope: write; unrestricted without a repository. The request body is an HTML page, or a gzipped tar with index.html at its root, of at most 100 MiB unpacked.
 * @summary Publish an artifact
 */
export const usePublishArtifact = <TError = ErrorType<ErrorBody>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof publishArtifact>>, TError,PublishArtifactMutationVariables, TContext>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient): UseMutationResult<
        Awaited<ReturnType<typeof publishArtifact>>,
        TError,
        PublishArtifactMutationVariables,
        TContext
      > => {
      return useMutation(getPublishArtifactMutationOptions(options), queryClient);
    }

export const getDeleteArtifactUrl = (id: string,) => {




  return `/api/artifacts/${encodeURIComponent(String(id))}`
}

/**
 * Scope: write.
 * @summary Delete an artifact and its versions
 */
export const deleteArtifact = async (id: string, options?: Parameters<typeof orvalFetch>[1]): Promise<DeletedWithEvent> => {

  return orvalFetch<DeletedWithEvent>(getDeleteArtifactUrl(id),
  {
    ...options,
    method: 'DELETE'


  }
);}





export const getDeleteArtifactMutationKey = () => ['deleteArtifact'] as const;

export const getDeleteArtifactMutationOptions = <TError = ErrorType<ErrorBody>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof deleteArtifact>>, TError,DeleteArtifactMutationVariables, TContext>, request?: SecondParameter<typeof orvalFetch>}
): UseMutationOptions<Awaited<ReturnType<typeof deleteArtifact>>, TError,DeleteArtifactMutationVariables, TContext> => {

const mutationKey = getDeleteArtifactMutationKey();
const {mutation: mutationOptions, request: requestOptions} = options ?
      options.mutation && 'mutationKey' in options.mutation && options.mutation.mutationKey ?
      options
      : {...options, mutation: {...options.mutation, mutationKey}}
      : {mutation: { mutationKey, }, request: undefined};




      const mutationFn: MutationFunction<Awaited<ReturnType<typeof deleteArtifact>>, DeleteArtifactMutationVariables> = (props) => {
          const {id} = props ?? {};

          return  deleteArtifact(id,requestOptions)
        }






  return  { mutationFn, ...mutationOptions }}

    export type DeleteArtifactMutationResult = NonNullable<Awaited<ReturnType<typeof deleteArtifact>>>

    export type DeleteArtifactMutationError = ErrorType<ErrorBody>
    export type DeleteArtifactMutationVariables = {id: string}

    /**
 * Scope: write.
 * @summary Delete an artifact and its versions
 */
export const useDeleteArtifact = <TError = ErrorType<ErrorBody>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof deleteArtifact>>, TError,DeleteArtifactMutationVariables, TContext>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient): UseMutationResult<
        Awaited<ReturnType<typeof deleteArtifact>>,
        TError,
        DeleteArtifactMutationVariables,
        TContext
      > => {
      return useMutation(getDeleteArtifactMutationOptions(options), queryClient);
    }

export const getGetArtifactUrl = (id: string,) => {




  return `/api/artifacts/${encodeURIComponent(String(id))}`
}

/**
 * Scope: read.
 * @summary Get an artifact with its versions
 */
export const getArtifact = async (id: string, options?: Parameters<typeof orvalFetch>[1]): Promise<Artifact> => {

  return orvalFetch<Artifact>(getGetArtifactUrl(id),
  {
    ...options,
    method: 'GET'


  }
);}





export const getGetArtifactQueryKey = (id: string,) => {
    return [
    `/api/artifacts/${id}`
    ] as const;
    }


export const getGetArtifactQueryOptions = <TData = Awaited<ReturnType<typeof getArtifact>>, TError = ErrorType<ErrorBody>>(id: string, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof getArtifact>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
) => {

const {query: queryOptions, request: requestOptions} = options ?? {};

  const queryKey =  queryOptions?.queryKey ?? getGetArtifactQueryKey(id);



    const queryFn: QueryFunction<Awaited<ReturnType<typeof getArtifact>>> = ({ signal }) => getArtifact(id, { signal, ...requestOptions });





   return  { queryKey, queryFn, enabled: id !== null && id !== undefined, ...queryOptions} as UseQueryOptions<Awaited<ReturnType<typeof getArtifact>>, TError, TData> & { queryKey: DataTag<QueryKey, TData, TError> }
}

export type GetArtifactQueryResult = NonNullable<Awaited<ReturnType<typeof getArtifact>>>
export type GetArtifactQueryError = ErrorType<ErrorBody>


/**
 * Scope: read.
 * @summary Get an artifact with its versions
 */
export function useGetArtifact<TData = Awaited<ReturnType<typeof getArtifact>>, TError = ErrorType<ErrorBody>>(
 id: string, options: { query:Partial<UseQueryOptions<Awaited<ReturnType<typeof getArtifact>>, TError, TData>> & Pick<
        DefinedInitialDataOptions<
          Awaited<ReturnType<typeof getArtifact>>,
          TError,
          Awaited<ReturnType<typeof getArtifact>>
        > , 'initialData'
      >, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  DefinedUseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: read.
 * @summary Get an artifact with its versions
 */
export function useGetArtifact<TData = Awaited<ReturnType<typeof getArtifact>>, TError = ErrorType<ErrorBody>>(
 id: string, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof getArtifact>>, TError, TData>> & Pick<
        UndefinedInitialDataOptions<
          Awaited<ReturnType<typeof getArtifact>>,
          TError,
          Awaited<ReturnType<typeof getArtifact>>
        > , 'initialData'
      >, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: read.
 * @summary Get an artifact with its versions
 */
export function useGetArtifact<TData = Awaited<ReturnType<typeof getArtifact>>, TError = ErrorType<ErrorBody>>(
 id: string, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof getArtifact>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: read.
 * @summary Get an artifact with its versions
 */
export function useGetArtifact<TData = Awaited<ReturnType<typeof getArtifact>>, TError = ErrorType<ErrorBody>>(
 id: string, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof getArtifact>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
 ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> } {

  const queryOptions = getGetArtifactQueryOptions(id,options)

  const query = useQuery(queryOptions, queryClient) as  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> };

  return withQueryKey(query, queryOptions.queryKey);
}







export const getEditArtifactUrl = (id: string,) => {




  return `/api/artifacts/${encodeURIComponent(String(id))}`
}

/**
 * Scope: write.
 * @summary Change an artifact's title or description, or pin it
 */
export const editArtifact = async (id: string,
    editArtifactRequest: EditArtifactRequest, options?: Parameters<typeof orvalFetch>[1]): Promise<ArtifactWrite> => {

    const getHeaders = (h?: NonNullable<RequestInit['headers']>): Record<string, string | readonly string[]> => {
    if (!h) return {};
    if (h instanceof Headers) return Object.fromEntries(h.entries());
    if (Symbol.iterator in h) {
      return Object.fromEntries(
        Array.from(h as Iterable<Iterable<string>>, (entry) => Array.from(entry) as [string, string]),
      );
    }
    const headers: Record<string, string | readonly string[]> = {};
    for (const [name, value] of Object.entries<string | readonly string[] | undefined>(h)) {
      if (value !== undefined) headers[name] = value;
    }
    return headers;
  };
return orvalFetch<ArtifactWrite>(getEditArtifactUrl(id),
  {
    ...options,
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', ...getHeaders(options?.headers) },
    body: JSON.stringify(editArtifactRequest)
  }
);}





export const getEditArtifactMutationKey = () => ['editArtifact'] as const;

export const getEditArtifactMutationOptions = <TError = ErrorType<ErrorBody>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof editArtifact>>, TError,EditArtifactMutationVariables, TContext>, request?: SecondParameter<typeof orvalFetch>}
): UseMutationOptions<Awaited<ReturnType<typeof editArtifact>>, TError,EditArtifactMutationVariables, TContext> => {

const mutationKey = getEditArtifactMutationKey();
const {mutation: mutationOptions, request: requestOptions} = options ?
      options.mutation && 'mutationKey' in options.mutation && options.mutation.mutationKey ?
      options
      : {...options, mutation: {...options.mutation, mutationKey}}
      : {mutation: { mutationKey, }, request: undefined};




      const mutationFn: MutationFunction<Awaited<ReturnType<typeof editArtifact>>, EditArtifactMutationVariables> = (props) => {
          const {id,data} = props ?? {};

          return  editArtifact(id,data,requestOptions)
        }






  return  { mutationFn, ...mutationOptions }}

    export type EditArtifactMutationResult = NonNullable<Awaited<ReturnType<typeof editArtifact>>>
    export type EditArtifactMutationBody = EditArtifactRequest
    export type EditArtifactMutationError = ErrorType<ErrorBody>
    export type EditArtifactMutationVariables = {id: string;data: EditArtifactRequest}

    /**
 * Scope: write.
 * @summary Change an artifact's title or description, or pin it
 */
export const useEditArtifact = <TError = ErrorType<ErrorBody>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof editArtifact>>, TError,EditArtifactMutationVariables, TContext>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient): UseMutationResult<
        Awaited<ReturnType<typeof editArtifact>>,
        TError,
        EditArtifactMutationVariables,
        TContext
      > => {
      return useMutation(getEditArtifactMutationOptions(options), queryClient);
    }

export const getListArtifactCommentsUrl = (id: string,) => {




  return `/api/artifacts/${encodeURIComponent(String(id))}/comments`
}

/**
 * Scope: read.
 * @summary List an artifact's comments, oldest first
 */
export const listArtifactComments = async (id: string, options?: Parameters<typeof orvalFetch>[1]): Promise<ArtifactComment[]> => {

  return orvalFetch<ArtifactComment[]>(getListArtifactCommentsUrl(id),
  {
    ...options,
    method: 'GET'


  }
);}





export const getListArtifactCommentsQueryKey = (id: string,) => {
    return [
    `/api/artifacts/${id}/comments`
    ] as const;
    }


export const getListArtifactCommentsQueryOptions = <TData = Awaited<ReturnType<typeof listArtifactComments>>, TError = ErrorType<ErrorBody>>(id: string, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof listArtifactComments>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
) => {

const {query: queryOptions, request: requestOptions} = options ?? {};

  const queryKey =  queryOptions?.queryKey ?? getListArtifactCommentsQueryKey(id);



    const queryFn: QueryFunction<Awaited<ReturnType<typeof listArtifactComments>>> = ({ signal }) => listArtifactComments(id, { signal, ...requestOptions });





   return  { queryKey, queryFn, enabled: id !== null && id !== undefined, ...queryOptions} as UseQueryOptions<Awaited<ReturnType<typeof listArtifactComments>>, TError, TData> & { queryKey: DataTag<QueryKey, TData, TError> }
}

export type ListArtifactCommentsQueryResult = NonNullable<Awaited<ReturnType<typeof listArtifactComments>>>
export type ListArtifactCommentsQueryError = ErrorType<ErrorBody>


/**
 * Scope: read.
 * @summary List an artifact's comments, oldest first
 */
export function useListArtifactComments<TData = Awaited<ReturnType<typeof listArtifactComments>>, TError = ErrorType<ErrorBody>>(
 id: string, options: { query:Partial<UseQueryOptions<Awaited<ReturnType<typeof listArtifactComments>>, TError, TData>> & Pick<
        DefinedInitialDataOptions<
          Awaited<ReturnType<typeof listArtifactComments>>,
          TError,
          Awaited<ReturnType<typeof listArtifactComments>>
        > , 'initialData'
      >, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  DefinedUseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: read.
 * @summary List an artifact's comments, oldest first
 */
export function useListArtifactComments<TData = Awaited<ReturnType<typeof listArtifactComments>>, TError = ErrorType<ErrorBody>>(
 id: string, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof listArtifactComments>>, TError, TData>> & Pick<
        UndefinedInitialDataOptions<
          Awaited<ReturnType<typeof listArtifactComments>>,
          TError,
          Awaited<ReturnType<typeof listArtifactComments>>
        > , 'initialData'
      >, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: read.
 * @summary List an artifact's comments, oldest first
 */
export function useListArtifactComments<TData = Awaited<ReturnType<typeof listArtifactComments>>, TError = ErrorType<ErrorBody>>(
 id: string, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof listArtifactComments>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: read.
 * @summary List an artifact's comments, oldest first
 */
export function useListArtifactComments<TData = Awaited<ReturnType<typeof listArtifactComments>>, TError = ErrorType<ErrorBody>>(
 id: string, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof listArtifactComments>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
 ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> } {

  const queryOptions = getListArtifactCommentsQueryOptions(id,options)

  const query = useQuery(queryOptions, queryClient) as  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> };

  return withQueryKey(query, queryOptions.queryKey);
}







export const getCommentArtifactUrl = (id: string,) => {




  return `/api/artifacts/${encodeURIComponent(String(id))}/comments`
}

/**
 * Scope: write.
 * @summary Comment on a version of an artifact
 */
export const commentArtifact = async (id: string,
    artifactCommentRequest: ArtifactCommentRequest, options?: Parameters<typeof orvalFetch>[1]): Promise<ArtifactCommentWrite> => {

    const getHeaders = (h?: NonNullable<RequestInit['headers']>): Record<string, string | readonly string[]> => {
    if (!h) return {};
    if (h instanceof Headers) return Object.fromEntries(h.entries());
    if (Symbol.iterator in h) {
      return Object.fromEntries(
        Array.from(h as Iterable<Iterable<string>>, (entry) => Array.from(entry) as [string, string]),
      );
    }
    const headers: Record<string, string | readonly string[]> = {};
    for (const [name, value] of Object.entries<string | readonly string[] | undefined>(h)) {
      if (value !== undefined) headers[name] = value;
    }
    return headers;
  };
return orvalFetch<ArtifactCommentWrite>(getCommentArtifactUrl(id),
  {
    ...options,
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...getHeaders(options?.headers) },
    body: JSON.stringify(artifactCommentRequest)
  }
);}





export const getCommentArtifactMutationKey = () => ['commentArtifact'] as const;

export const getCommentArtifactMutationOptions = <TError = ErrorType<ErrorBody>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof commentArtifact>>, TError,CommentArtifactMutationVariables, TContext>, request?: SecondParameter<typeof orvalFetch>}
): UseMutationOptions<Awaited<ReturnType<typeof commentArtifact>>, TError,CommentArtifactMutationVariables, TContext> => {

const mutationKey = getCommentArtifactMutationKey();
const {mutation: mutationOptions, request: requestOptions} = options ?
      options.mutation && 'mutationKey' in options.mutation && options.mutation.mutationKey ?
      options
      : {...options, mutation: {...options.mutation, mutationKey}}
      : {mutation: { mutationKey, }, request: undefined};




      const mutationFn: MutationFunction<Awaited<ReturnType<typeof commentArtifact>>, CommentArtifactMutationVariables> = (props) => {
          const {id,data} = props ?? {};

          return  commentArtifact(id,data,requestOptions)
        }






  return  { mutationFn, ...mutationOptions }}

    export type CommentArtifactMutationResult = NonNullable<Awaited<ReturnType<typeof commentArtifact>>>
    export type CommentArtifactMutationBody = ArtifactCommentRequest
    export type CommentArtifactMutationError = ErrorType<ErrorBody>
    export type CommentArtifactMutationVariables = {id: string;data: ArtifactCommentRequest}

    /**
 * Scope: write.
 * @summary Comment on a version of an artifact
 */
export const useCommentArtifact = <TError = ErrorType<ErrorBody>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof commentArtifact>>, TError,CommentArtifactMutationVariables, TContext>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient): UseMutationResult<
        Awaited<ReturnType<typeof commentArtifact>>,
        TError,
        CommentArtifactMutationVariables,
        TContext
      > => {
      return useMutation(getCommentArtifactMutationOptions(options), queryClient);
    }

export const getListArtifactDocumentsUrl = (id: string,
    params?: ListArtifactDocumentsParams,) => {
  const normalizedParams = new URLSearchParams();

  Object.entries(params || {}).forEach(([key, value]) => {

    if (value !== undefined) {
      normalizedParams.append(key, value === null ? 'null' : String(value))
    }
  });

  const stringifiedParams = normalizedParams.toString();

  return stringifiedParams.length > 0 ? `/api/artifacts/${encodeURIComponent(String(id))}/documents?${stringifiedParams}` : `/api/artifacts/${encodeURIComponent(String(id))}/documents`
}

/**
 * Scope: read. Refused (409) when the artifact has no database, as are the other calls.
 * @summary List the documents in an artifact's database, by collection and id
 */
export const listArtifactDocuments = async (id: string,
    params?: ListArtifactDocumentsParams, options?: Parameters<typeof orvalFetch>[1]): Promise<ArtifactDocument[]> => {

  return orvalFetch<ArtifactDocument[]>(getListArtifactDocumentsUrl(id,params),
  {
    ...options,
    method: 'GET'


  }
);}





export const getListArtifactDocumentsQueryKey = (id: string,
    params?: ListArtifactDocumentsParams,) => {
    return [
    `/api/artifacts/${id}/documents`, ...(params ? [params] : [])
    ] as const;
    }


export const getListArtifactDocumentsQueryOptions = <TData = Awaited<ReturnType<typeof listArtifactDocuments>>, TError = ErrorType<ErrorBody>>(id: string,
    params?: ListArtifactDocumentsParams, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof listArtifactDocuments>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
) => {

const {query: queryOptions, request: requestOptions} = options ?? {};

  const queryKey =  queryOptions?.queryKey ?? getListArtifactDocumentsQueryKey(id,params);



    const queryFn: QueryFunction<Awaited<ReturnType<typeof listArtifactDocuments>>> = ({ signal }) => listArtifactDocuments(id,params, { signal, ...requestOptions });





   return  { queryKey, queryFn, enabled: id !== null && id !== undefined, ...queryOptions} as UseQueryOptions<Awaited<ReturnType<typeof listArtifactDocuments>>, TError, TData> & { queryKey: DataTag<QueryKey, TData, TError> }
}

export type ListArtifactDocumentsQueryResult = NonNullable<Awaited<ReturnType<typeof listArtifactDocuments>>>
export type ListArtifactDocumentsQueryError = ErrorType<ErrorBody>


/**
 * Scope: read. Refused (409) when the artifact has no database, as are the other calls.
 * @summary List the documents in an artifact's database, by collection and id
 */
export function useListArtifactDocuments<TData = Awaited<ReturnType<typeof listArtifactDocuments>>, TError = ErrorType<ErrorBody>>(
 id: string,
    params: undefined |  ListArtifactDocumentsParams, options: { query:Partial<UseQueryOptions<Awaited<ReturnType<typeof listArtifactDocuments>>, TError, TData>> & Pick<
        DefinedInitialDataOptions<
          Awaited<ReturnType<typeof listArtifactDocuments>>,
          TError,
          Awaited<ReturnType<typeof listArtifactDocuments>>
        > , 'initialData'
      >, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  DefinedUseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: read. Refused (409) when the artifact has no database, as are the other calls.
 * @summary List the documents in an artifact's database, by collection and id
 */
export function useListArtifactDocuments<TData = Awaited<ReturnType<typeof listArtifactDocuments>>, TError = ErrorType<ErrorBody>>(
 id: string,
    params?: ListArtifactDocumentsParams, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof listArtifactDocuments>>, TError, TData>> & Pick<
        UndefinedInitialDataOptions<
          Awaited<ReturnType<typeof listArtifactDocuments>>,
          TError,
          Awaited<ReturnType<typeof listArtifactDocuments>>
        > , 'initialData'
      >, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: read. Refused (409) when the artifact has no database, as are the other calls.
 * @summary List the documents in an artifact's database, by collection and id
 */
export function useListArtifactDocuments<TData = Awaited<ReturnType<typeof listArtifactDocuments>>, TError = ErrorType<ErrorBody>>(
 id: string,
    params?: ListArtifactDocumentsParams, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof listArtifactDocuments>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: read. Refused (409) when the artifact has no database, as are the other calls.
 * @summary List the documents in an artifact's database, by collection and id
 */
export function useListArtifactDocuments<TData = Awaited<ReturnType<typeof listArtifactDocuments>>, TError = ErrorType<ErrorBody>>(
 id: string,
    params?: ListArtifactDocumentsParams, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof listArtifactDocuments>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
 ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> } {

  const queryOptions = getListArtifactDocumentsQueryOptions(id,params,options)

  const query = useQuery(queryOptions, queryClient) as  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> };

  return withQueryKey(query, queryOptions.queryKey);
}







export const getDeleteArtifactDocumentUrl = (id: string,
    collection: string,
    document: string,
    params?: DeleteArtifactDocumentParams,) => {
  const normalizedParams = new URLSearchParams();

  Object.entries(params || {}).forEach(([key, value]) => {

    if (value !== undefined) {
      normalizedParams.append(key, value === null ? 'null' : String(value))
    }
  });

  const stringifiedParams = normalizedParams.toString();

  return stringifiedParams.length > 0 ? `/api/artifacts/${encodeURIComponent(String(id))}/documents/${encodeURIComponent(String(collection))}/${encodeURIComponent(String(document))}?${stringifiedParams}` : `/api/artifacts/${encodeURIComponent(String(id))}/documents/${encodeURIComponent(String(collection))}/${encodeURIComponent(String(document))}`
}

/**
 * Scope: write.
 * @summary Delete a document
 */
export const deleteArtifactDocument = async (id: string,
    collection: string,
    document: string,
    params?: DeleteArtifactDocumentParams, options?: Parameters<typeof orvalFetch>[1]): Promise<DeletedName> => {

  return orvalFetch<DeletedName>(getDeleteArtifactDocumentUrl(id,collection,document,params),
  {
    ...options,
    method: 'DELETE'


  }
);}





export const getDeleteArtifactDocumentMutationKey = () => ['deleteArtifactDocument'] as const;

export const getDeleteArtifactDocumentMutationOptions = <TError = ErrorType<ErrorBody>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof deleteArtifactDocument>>, TError,DeleteArtifactDocumentMutationVariables, TContext>, request?: SecondParameter<typeof orvalFetch>}
): UseMutationOptions<Awaited<ReturnType<typeof deleteArtifactDocument>>, TError,DeleteArtifactDocumentMutationVariables, TContext> => {

const mutationKey = getDeleteArtifactDocumentMutationKey();
const {mutation: mutationOptions, request: requestOptions} = options ?
      options.mutation && 'mutationKey' in options.mutation && options.mutation.mutationKey ?
      options
      : {...options, mutation: {...options.mutation, mutationKey}}
      : {mutation: { mutationKey, }, request: undefined};




      const mutationFn: MutationFunction<Awaited<ReturnType<typeof deleteArtifactDocument>>, DeleteArtifactDocumentMutationVariables> = (props) => {
          const {id,collection,document,params} = props ?? {};

          return  deleteArtifactDocument(id,collection,document,params,requestOptions)
        }






  return  { mutationFn, ...mutationOptions }}

    export type DeleteArtifactDocumentMutationResult = NonNullable<Awaited<ReturnType<typeof deleteArtifactDocument>>>

    export type DeleteArtifactDocumentMutationError = ErrorType<ErrorBody>
    export type DeleteArtifactDocumentMutationVariables = {id: string;collection: string;document: string;params?: DeleteArtifactDocumentParams}

    /**
 * Scope: write.
 * @summary Delete a document
 */
export const useDeleteArtifactDocument = <TError = ErrorType<ErrorBody>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof deleteArtifactDocument>>, TError,DeleteArtifactDocumentMutationVariables, TContext>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient): UseMutationResult<
        Awaited<ReturnType<typeof deleteArtifactDocument>>,
        TError,
        DeleteArtifactDocumentMutationVariables,
        TContext
      > => {
      return useMutation(getDeleteArtifactDocumentMutationOptions(options), queryClient);
    }

export const getGetArtifactDocumentUrl = (id: string,
    collection: string,
    document: string,) => {




  return `/api/artifacts/${encodeURIComponent(String(id))}/documents/${encodeURIComponent(String(collection))}/${encodeURIComponent(String(document))}`
}

/**
 * Scope: read.
 * @summary Get a document
 */
export const getArtifactDocument = async (id: string,
    collection: string,
    document: string, options?: Parameters<typeof orvalFetch>[1]): Promise<ArtifactDocument> => {

  return orvalFetch<ArtifactDocument>(getGetArtifactDocumentUrl(id,collection,document),
  {
    ...options,
    method: 'GET'


  }
);}





export const getGetArtifactDocumentQueryKey = (id: string,
    collection: string,
    document: string,) => {
    return [
    `/api/artifacts/${id}/documents/${collection}/${document}`
    ] as const;
    }


export const getGetArtifactDocumentQueryOptions = <TData = Awaited<ReturnType<typeof getArtifactDocument>>, TError = ErrorType<ErrorBody>>(id: string,
    collection: string,
    document: string, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof getArtifactDocument>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
) => {

const {query: queryOptions, request: requestOptions} = options ?? {};

  const queryKey =  queryOptions?.queryKey ?? getGetArtifactDocumentQueryKey(id,collection,document);



    const queryFn: QueryFunction<Awaited<ReturnType<typeof getArtifactDocument>>> = ({ signal }) => getArtifactDocument(id,collection,document, { signal, ...requestOptions });





   return  { queryKey, queryFn, enabled: id !== null && id !== undefined && collection !== null && collection !== undefined && document !== null && document !== undefined, ...queryOptions} as UseQueryOptions<Awaited<ReturnType<typeof getArtifactDocument>>, TError, TData> & { queryKey: DataTag<QueryKey, TData, TError> }
}

export type GetArtifactDocumentQueryResult = NonNullable<Awaited<ReturnType<typeof getArtifactDocument>>>
export type GetArtifactDocumentQueryError = ErrorType<ErrorBody>


/**
 * Scope: read.
 * @summary Get a document
 */
export function useGetArtifactDocument<TData = Awaited<ReturnType<typeof getArtifactDocument>>, TError = ErrorType<ErrorBody>>(
 id: string,
    collection: string,
    document: string, options: { query:Partial<UseQueryOptions<Awaited<ReturnType<typeof getArtifactDocument>>, TError, TData>> & Pick<
        DefinedInitialDataOptions<
          Awaited<ReturnType<typeof getArtifactDocument>>,
          TError,
          Awaited<ReturnType<typeof getArtifactDocument>>
        > , 'initialData'
      >, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  DefinedUseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: read.
 * @summary Get a document
 */
export function useGetArtifactDocument<TData = Awaited<ReturnType<typeof getArtifactDocument>>, TError = ErrorType<ErrorBody>>(
 id: string,
    collection: string,
    document: string, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof getArtifactDocument>>, TError, TData>> & Pick<
        UndefinedInitialDataOptions<
          Awaited<ReturnType<typeof getArtifactDocument>>,
          TError,
          Awaited<ReturnType<typeof getArtifactDocument>>
        > , 'initialData'
      >, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: read.
 * @summary Get a document
 */
export function useGetArtifactDocument<TData = Awaited<ReturnType<typeof getArtifactDocument>>, TError = ErrorType<ErrorBody>>(
 id: string,
    collection: string,
    document: string, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof getArtifactDocument>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: read.
 * @summary Get a document
 */
export function useGetArtifactDocument<TData = Awaited<ReturnType<typeof getArtifactDocument>>, TError = ErrorType<ErrorBody>>(
 id: string,
    collection: string,
    document: string, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof getArtifactDocument>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
 ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> } {

  const queryOptions = getGetArtifactDocumentQueryOptions(id,collection,document,options)

  const query = useQuery(queryOptions, queryClient) as  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> };

  return withQueryKey(query, queryOptions.queryKey);
}







export const getUpdateArtifactDocumentUrl = (id: string,
    collection: string,
    document: string,) => {




  return `/api/artifacts/${encodeURIComponent(String(id))}/documents/${encodeURIComponent(String(collection))}/${encodeURIComponent(String(document))}`
}

/**
 * Scope: write. Fields that data doesn't name stay as they are.
 * @summary Replace some top-level fields of a document
 */
export const updateArtifactDocument = async (id: string,
    collection: string,
    document: string,
    documentRequest: DocumentRequest, options?: Parameters<typeof orvalFetch>[1]): Promise<ArtifactDocument> => {

    const getHeaders = (h?: NonNullable<RequestInit['headers']>): Record<string, string | readonly string[]> => {
    if (!h) return {};
    if (h instanceof Headers) return Object.fromEntries(h.entries());
    if (Symbol.iterator in h) {
      return Object.fromEntries(
        Array.from(h as Iterable<Iterable<string>>, (entry) => Array.from(entry) as [string, string]),
      );
    }
    const headers: Record<string, string | readonly string[]> = {};
    for (const [name, value] of Object.entries<string | readonly string[] | undefined>(h)) {
      if (value !== undefined) headers[name] = value;
    }
    return headers;
  };
return orvalFetch<ArtifactDocument>(getUpdateArtifactDocumentUrl(id,collection,document),
  {
    ...options,
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', ...getHeaders(options?.headers) },
    body: JSON.stringify(documentRequest)
  }
);}





export const getUpdateArtifactDocumentMutationKey = () => ['updateArtifactDocument'] as const;

export const getUpdateArtifactDocumentMutationOptions = <TError = ErrorType<ErrorBody>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof updateArtifactDocument>>, TError,UpdateArtifactDocumentMutationVariables, TContext>, request?: SecondParameter<typeof orvalFetch>}
): UseMutationOptions<Awaited<ReturnType<typeof updateArtifactDocument>>, TError,UpdateArtifactDocumentMutationVariables, TContext> => {

const mutationKey = getUpdateArtifactDocumentMutationKey();
const {mutation: mutationOptions, request: requestOptions} = options ?
      options.mutation && 'mutationKey' in options.mutation && options.mutation.mutationKey ?
      options
      : {...options, mutation: {...options.mutation, mutationKey}}
      : {mutation: { mutationKey, }, request: undefined};




      const mutationFn: MutationFunction<Awaited<ReturnType<typeof updateArtifactDocument>>, UpdateArtifactDocumentMutationVariables> = (props) => {
          const {id,collection,document,data} = props ?? {};

          return  updateArtifactDocument(id,collection,document,data,requestOptions)
        }






  return  { mutationFn, ...mutationOptions }}

    export type UpdateArtifactDocumentMutationResult = NonNullable<Awaited<ReturnType<typeof updateArtifactDocument>>>
    export type UpdateArtifactDocumentMutationBody = DocumentRequest
    export type UpdateArtifactDocumentMutationError = ErrorType<ErrorBody>
    export type UpdateArtifactDocumentMutationVariables = {id: string;collection: string;document: string;data: DocumentRequest}

    /**
 * Scope: write. Fields that data doesn't name stay as they are.
 * @summary Replace some top-level fields of a document
 */
export const useUpdateArtifactDocument = <TError = ErrorType<ErrorBody>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof updateArtifactDocument>>, TError,UpdateArtifactDocumentMutationVariables, TContext>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient): UseMutationResult<
        Awaited<ReturnType<typeof updateArtifactDocument>>,
        TError,
        UpdateArtifactDocumentMutationVariables,
        TContext
      > => {
      return useMutation(getUpdateArtifactDocumentMutationOptions(options), queryClient);
    }

export const getSetArtifactDocumentUrl = (id: string,
    collection: string,
    document: string,) => {




  return `/api/artifacts/${encodeURIComponent(String(id))}/documents/${encodeURIComponent(String(collection))}/${encodeURIComponent(String(document))}`
}

/**
 * Scope: write. A document holds at most 256 KiB of JSON, and a database 5,000 documents and 20 MiB.
 * @summary Create or replace a document
 */
export const setArtifactDocument = async (id: string,
    collection: string,
    document: string,
    documentRequest: DocumentRequest, options?: Parameters<typeof orvalFetch>[1]): Promise<ArtifactDocument> => {

    const getHeaders = (h?: NonNullable<RequestInit['headers']>): Record<string, string | readonly string[]> => {
    if (!h) return {};
    if (h instanceof Headers) return Object.fromEntries(h.entries());
    if (Symbol.iterator in h) {
      return Object.fromEntries(
        Array.from(h as Iterable<Iterable<string>>, (entry) => Array.from(entry) as [string, string]),
      );
    }
    const headers: Record<string, string | readonly string[]> = {};
    for (const [name, value] of Object.entries<string | readonly string[] | undefined>(h)) {
      if (value !== undefined) headers[name] = value;
    }
    return headers;
  };
return orvalFetch<ArtifactDocument>(getSetArtifactDocumentUrl(id,collection,document),
  {
    ...options,
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', ...getHeaders(options?.headers) },
    body: JSON.stringify(documentRequest)
  }
);}





export const getSetArtifactDocumentMutationKey = () => ['setArtifactDocument'] as const;

export const getSetArtifactDocumentMutationOptions = <TError = ErrorType<ErrorBody>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof setArtifactDocument>>, TError,SetArtifactDocumentMutationVariables, TContext>, request?: SecondParameter<typeof orvalFetch>}
): UseMutationOptions<Awaited<ReturnType<typeof setArtifactDocument>>, TError,SetArtifactDocumentMutationVariables, TContext> => {

const mutationKey = getSetArtifactDocumentMutationKey();
const {mutation: mutationOptions, request: requestOptions} = options ?
      options.mutation && 'mutationKey' in options.mutation && options.mutation.mutationKey ?
      options
      : {...options, mutation: {...options.mutation, mutationKey}}
      : {mutation: { mutationKey, }, request: undefined};




      const mutationFn: MutationFunction<Awaited<ReturnType<typeof setArtifactDocument>>, SetArtifactDocumentMutationVariables> = (props) => {
          const {id,collection,document,data} = props ?? {};

          return  setArtifactDocument(id,collection,document,data,requestOptions)
        }






  return  { mutationFn, ...mutationOptions }}

    export type SetArtifactDocumentMutationResult = NonNullable<Awaited<ReturnType<typeof setArtifactDocument>>>
    export type SetArtifactDocumentMutationBody = DocumentRequest
    export type SetArtifactDocumentMutationError = ErrorType<ErrorBody>
    export type SetArtifactDocumentMutationVariables = {id: string;collection: string;document: string;data: DocumentRequest}

    /**
 * Scope: write. A document holds at most 256 KiB of JSON, and a database 5,000 documents and 20 MiB.
 * @summary Create or replace a document
 */
export const useSetArtifactDocument = <TError = ErrorType<ErrorBody>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof setArtifactDocument>>, TError,SetArtifactDocumentMutationVariables, TContext>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient): UseMutationResult<
        Awaited<ReturnType<typeof setArtifactDocument>>,
        TError,
        SetArtifactDocumentMutationVariables,
        TContext
      > => {
      return useMutation(getSetArtifactDocumentMutationOptions(options), queryClient);
    }

export const getSendArtifactMessageUrl = (id: string,) => {




  return `/api/artifacts/${encodeURIComponent(String(id))}/message`
}

/**
 * Scope: write, with the signature of one of the caller's passkeys. Saves a new comment and sends it, or sends an earlier one again. The chat's machine delivers it; after 10 minutes it expires.
 * @summary Send a comment to the chat that published an artifact
 */
export const sendArtifactMessage = async (id: string,
    signedRequest: SignedRequest, options?: Parameters<typeof orvalFetch>[1]): Promise<ArtifactCommentWrite> => {

    const getHeaders = (h?: NonNullable<RequestInit['headers']>): Record<string, string | readonly string[]> => {
    if (!h) return {};
    if (h instanceof Headers) return Object.fromEntries(h.entries());
    if (Symbol.iterator in h) {
      return Object.fromEntries(
        Array.from(h as Iterable<Iterable<string>>, (entry) => Array.from(entry) as [string, string]),
      );
    }
    const headers: Record<string, string | readonly string[]> = {};
    for (const [name, value] of Object.entries<string | readonly string[] | undefined>(h)) {
      if (value !== undefined) headers[name] = value;
    }
    return headers;
  };
return orvalFetch<ArtifactCommentWrite>(getSendArtifactMessageUrl(id),
  {
    ...options,
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...getHeaders(options?.headers) },
    body: JSON.stringify(signedRequest)
  }
);}





export const getSendArtifactMessageMutationKey = () => ['sendArtifactMessage'] as const;

export const getSendArtifactMessageMutationOptions = <TError = ErrorType<ErrorBody>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof sendArtifactMessage>>, TError,SendArtifactMessageMutationVariables, TContext>, request?: SecondParameter<typeof orvalFetch>}
): UseMutationOptions<Awaited<ReturnType<typeof sendArtifactMessage>>, TError,SendArtifactMessageMutationVariables, TContext> => {

const mutationKey = getSendArtifactMessageMutationKey();
const {mutation: mutationOptions, request: requestOptions} = options ?
      options.mutation && 'mutationKey' in options.mutation && options.mutation.mutationKey ?
      options
      : {...options, mutation: {...options.mutation, mutationKey}}
      : {mutation: { mutationKey, }, request: undefined};




      const mutationFn: MutationFunction<Awaited<ReturnType<typeof sendArtifactMessage>>, SendArtifactMessageMutationVariables> = (props) => {
          const {id,data} = props ?? {};

          return  sendArtifactMessage(id,data,requestOptions)
        }






  return  { mutationFn, ...mutationOptions }}

    export type SendArtifactMessageMutationResult = NonNullable<Awaited<ReturnType<typeof sendArtifactMessage>>>
    export type SendArtifactMessageMutationBody = SignedRequest
    export type SendArtifactMessageMutationError = ErrorType<ErrorBody>
    export type SendArtifactMessageMutationVariables = {id: string;data: SignedRequest}

    /**
 * Scope: write, with the signature of one of the caller's passkeys. Saves a new comment and sends it, or sends an earlier one again. The chat's machine delivers it; after 10 minutes it expires.
 * @summary Send a comment to the chat that published an artifact
 */
export const useSendArtifactMessage = <TError = ErrorType<ErrorBody>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof sendArtifactMessage>>, TError,SendArtifactMessageMutationVariables, TContext>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient): UseMutationResult<
        Awaited<ReturnType<typeof sendArtifactMessage>>,
        TError,
        SendArtifactMessageMutationVariables,
        TContext
      > => {
      return useMutation(getSendArtifactMessageMutationOptions(options), queryClient);
    }

export const getAnswerArtifactMessageUrl = (id: string,) => {




  return `/api/artifacts/${encodeURIComponent(String(id))}/message`
}

/**
 * Scope: write, from the chat's machine. A comment can be taken once, and is sent from then on. With reason, a taken one is marked as failed.
 * @summary Take a waiting comment to deliver it, or say why it failed
 */
export const answerArtifactMessage = async (id: string,
    answerMessageRequest: AnswerMessageRequest, options?: Parameters<typeof orvalFetch>[1]): Promise<ArtifactCommentWrite> => {

    const getHeaders = (h?: NonNullable<RequestInit['headers']>): Record<string, string | readonly string[]> => {
    if (!h) return {};
    if (h instanceof Headers) return Object.fromEntries(h.entries());
    if (Symbol.iterator in h) {
      return Object.fromEntries(
        Array.from(h as Iterable<Iterable<string>>, (entry) => Array.from(entry) as [string, string]),
      );
    }
    const headers: Record<string, string | readonly string[]> = {};
    for (const [name, value] of Object.entries<string | readonly string[] | undefined>(h)) {
      if (value !== undefined) headers[name] = value;
    }
    return headers;
  };
return orvalFetch<ArtifactCommentWrite>(getAnswerArtifactMessageUrl(id),
  {
    ...options,
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', ...getHeaders(options?.headers) },
    body: JSON.stringify(answerMessageRequest)
  }
);}





export const getAnswerArtifactMessageMutationKey = () => ['answerArtifactMessage'] as const;

export const getAnswerArtifactMessageMutationOptions = <TError = ErrorType<ErrorBody>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof answerArtifactMessage>>, TError,AnswerArtifactMessageMutationVariables, TContext>, request?: SecondParameter<typeof orvalFetch>}
): UseMutationOptions<Awaited<ReturnType<typeof answerArtifactMessage>>, TError,AnswerArtifactMessageMutationVariables, TContext> => {

const mutationKey = getAnswerArtifactMessageMutationKey();
const {mutation: mutationOptions, request: requestOptions} = options ?
      options.mutation && 'mutationKey' in options.mutation && options.mutation.mutationKey ?
      options
      : {...options, mutation: {...options.mutation, mutationKey}}
      : {mutation: { mutationKey, }, request: undefined};




      const mutationFn: MutationFunction<Awaited<ReturnType<typeof answerArtifactMessage>>, AnswerArtifactMessageMutationVariables> = (props) => {
          const {id,data} = props ?? {};

          return  answerArtifactMessage(id,data,requestOptions)
        }






  return  { mutationFn, ...mutationOptions }}

    export type AnswerArtifactMessageMutationResult = NonNullable<Awaited<ReturnType<typeof answerArtifactMessage>>>
    export type AnswerArtifactMessageMutationBody = AnswerMessageRequest
    export type AnswerArtifactMessageMutationError = ErrorType<ErrorBody>
    export type AnswerArtifactMessageMutationVariables = {id: string;data: AnswerMessageRequest}

    /**
 * Scope: write, from the chat's machine. A comment can be taken once, and is sent from then on. With reason, a taken one is marked as failed.
 * @summary Take a waiting comment to deliver it, or say why it failed
 */
export const useAnswerArtifactMessage = <TError = ErrorType<ErrorBody>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof answerArtifactMessage>>, TError,AnswerArtifactMessageMutationVariables, TContext>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient): UseMutationResult<
        Awaited<ReturnType<typeof answerArtifactMessage>>,
        TError,
        AnswerArtifactMessageMutationVariables,
        TContext
      > => {
      return useMutation(getAnswerArtifactMessageMutationOptions(options), queryClient);
    }

export const getChallengeArtifactMessageUrl = (id: string,) => {




  return `/api/artifacts/${encodeURIComponent(String(id))}/message/challenge`
}

/**
 * Scope: write. Returns the options for navigator.credentials.get. The signature is good once, within 5 minutes, for this artifact, chat and comment. Returns 409 when the latest version was published by no chat or by another one, the comment isn't the caller's, or another one is waiting.
 * @summary Ask for the signature that sending a comment to an artifact's chat needs
 */
export const challengeArtifactMessage = async (id: string,
    artifactMessageTerms: ArtifactMessageTerms, options?: Parameters<typeof orvalFetch>[1]): Promise<PasskeyOptions> => {

    const getHeaders = (h?: NonNullable<RequestInit['headers']>): Record<string, string | readonly string[]> => {
    if (!h) return {};
    if (h instanceof Headers) return Object.fromEntries(h.entries());
    if (Symbol.iterator in h) {
      return Object.fromEntries(
        Array.from(h as Iterable<Iterable<string>>, (entry) => Array.from(entry) as [string, string]),
      );
    }
    const headers: Record<string, string | readonly string[]> = {};
    for (const [name, value] of Object.entries<string | readonly string[] | undefined>(h)) {
      if (value !== undefined) headers[name] = value;
    }
    return headers;
  };
return orvalFetch<PasskeyOptions>(getChallengeArtifactMessageUrl(id),
  {
    ...options,
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...getHeaders(options?.headers) },
    body: JSON.stringify(artifactMessageTerms)
  }
);}





export const getChallengeArtifactMessageMutationKey = () => ['challengeArtifactMessage'] as const;

export const getChallengeArtifactMessageMutationOptions = <TError = ErrorType<ErrorBody>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof challengeArtifactMessage>>, TError,ChallengeArtifactMessageMutationVariables, TContext>, request?: SecondParameter<typeof orvalFetch>}
): UseMutationOptions<Awaited<ReturnType<typeof challengeArtifactMessage>>, TError,ChallengeArtifactMessageMutationVariables, TContext> => {

const mutationKey = getChallengeArtifactMessageMutationKey();
const {mutation: mutationOptions, request: requestOptions} = options ?
      options.mutation && 'mutationKey' in options.mutation && options.mutation.mutationKey ?
      options
      : {...options, mutation: {...options.mutation, mutationKey}}
      : {mutation: { mutationKey, }, request: undefined};




      const mutationFn: MutationFunction<Awaited<ReturnType<typeof challengeArtifactMessage>>, ChallengeArtifactMessageMutationVariables> = (props) => {
          const {id,data} = props ?? {};

          return  challengeArtifactMessage(id,data,requestOptions)
        }






  return  { mutationFn, ...mutationOptions }}

    export type ChallengeArtifactMessageMutationResult = NonNullable<Awaited<ReturnType<typeof challengeArtifactMessage>>>
    export type ChallengeArtifactMessageMutationBody = ArtifactMessageTerms
    export type ChallengeArtifactMessageMutationError = ErrorType<ErrorBody>
    export type ChallengeArtifactMessageMutationVariables = {id: string;data: ArtifactMessageTerms}

    /**
 * Scope: write. Returns the options for navigator.credentials.get. The signature is good once, within 5 minutes, for this artifact, chat and comment. Returns 409 when the latest version was published by no chat or by another one, the comment isn't the caller's, or another one is waiting.
 * @summary Ask for the signature that sending a comment to an artifact's chat needs
 */
export const useChallengeArtifactMessage = <TError = ErrorType<ErrorBody>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof challengeArtifactMessage>>, TError,ChallengeArtifactMessageMutationVariables, TContext>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient): UseMutationResult<
        Awaited<ReturnType<typeof challengeArtifactMessage>>,
        TError,
        ChallengeArtifactMessageMutationVariables,
        TContext
      > => {
      return useMutation(getChallengeArtifactMessageMutationOptions(options), queryClient);
    }

export const getAddArtifactVersionUrl = (id: string,
    params?: AddArtifactVersionParams,) => {
  const normalizedParams = new URLSearchParams();

  Object.entries(params || {}).forEach(([key, value]) => {

    if (value !== undefined) {
      normalizedParams.append(key, value === null ? 'null' : String(value))
    }
  });

  const stringifiedParams = normalizedParams.toString();

  return stringifiedParams.length > 0 ? `/api/artifacts/${encodeURIComponent(String(id))}/versions?${stringifiedParams}` : `/api/artifacts/${encodeURIComponent(String(id))}/versions`
}

/**
 * Scope: write. Takes the same request body as publishing an artifact.
 * @summary Publish a new version of an artifact
 */
export const addArtifactVersion = async (id: string,
    addArtifactVersionBody: Blob | string,
    params?: AddArtifactVersionParams, options?: Parameters<typeof orvalFetch>[1]): Promise<ArtifactWrite> => {

  return orvalFetch<ArtifactWrite>(getAddArtifactVersionUrl(id,params),
  {
    ...options,
    method: 'POST'
    ,
    body: addArtifactVersionBody
  }
);}





export const getAddArtifactVersionMutationKey = () => ['addArtifactVersion'] as const;

export const getAddArtifactVersionMutationOptions = <TError = ErrorType<ErrorBody>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof addArtifactVersion>>, TError,AddArtifactVersionMutationVariables, TContext>, request?: SecondParameter<typeof orvalFetch>}
): UseMutationOptions<Awaited<ReturnType<typeof addArtifactVersion>>, TError,AddArtifactVersionMutationVariables, TContext> => {

const mutationKey = getAddArtifactVersionMutationKey();
const {mutation: mutationOptions, request: requestOptions} = options ?
      options.mutation && 'mutationKey' in options.mutation && options.mutation.mutationKey ?
      options
      : {...options, mutation: {...options.mutation, mutationKey}}
      : {mutation: { mutationKey, }, request: undefined};




      const mutationFn: MutationFunction<Awaited<ReturnType<typeof addArtifactVersion>>, AddArtifactVersionMutationVariables> = (props) => {
          const {id,data,params} = props ?? {};

          return  addArtifactVersion(id,data,params,requestOptions)
        }






  return  { mutationFn, ...mutationOptions }}

    export type AddArtifactVersionMutationResult = NonNullable<Awaited<ReturnType<typeof addArtifactVersion>>>
    export type AddArtifactVersionMutationBody = Blob | string
    export type AddArtifactVersionMutationError = ErrorType<ErrorBody>
    export type AddArtifactVersionMutationVariables = {id: string;data: Blob | string;params?: AddArtifactVersionParams}

    /**
 * Scope: write. Takes the same request body as publishing an artifact.
 * @summary Publish a new version of an artifact
 */
export const useAddArtifactVersion = <TError = ErrorType<ErrorBody>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof addArtifactVersion>>, TError,AddArtifactVersionMutationVariables, TContext>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient): UseMutationResult<
        Awaited<ReturnType<typeof addArtifactVersion>>,
        TError,
        AddArtifactVersionMutationVariables,
        TContext
      > => {
      return useMutation(getAddArtifactVersionMutationOptions(options), queryClient);
    }

export const getDeleteArtifactVersionUrl = (id: string,
    number: number,) => {




  return `/api/artifacts/${encodeURIComponent(String(id))}/versions/${encodeURIComponent(String(number))}`
}

/**
 * Scope: write. The only version left can't be deleted.
 * @summary Delete a version of an artifact
 */
export const deleteArtifactVersion = async (id: string,
    number: number, options?: Parameters<typeof orvalFetch>[1]): Promise<DeletedWithEvent> => {

  return orvalFetch<DeletedWithEvent>(getDeleteArtifactVersionUrl(id,number),
  {
    ...options,
    method: 'DELETE'


  }
);}





export const getDeleteArtifactVersionMutationKey = () => ['deleteArtifactVersion'] as const;

export const getDeleteArtifactVersionMutationOptions = <TError = ErrorType<ErrorBody>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof deleteArtifactVersion>>, TError,DeleteArtifactVersionMutationVariables, TContext>, request?: SecondParameter<typeof orvalFetch>}
): UseMutationOptions<Awaited<ReturnType<typeof deleteArtifactVersion>>, TError,DeleteArtifactVersionMutationVariables, TContext> => {

const mutationKey = getDeleteArtifactVersionMutationKey();
const {mutation: mutationOptions, request: requestOptions} = options ?
      options.mutation && 'mutationKey' in options.mutation && options.mutation.mutationKey ?
      options
      : {...options, mutation: {...options.mutation, mutationKey}}
      : {mutation: { mutationKey, }, request: undefined};




      const mutationFn: MutationFunction<Awaited<ReturnType<typeof deleteArtifactVersion>>, DeleteArtifactVersionMutationVariables> = (props) => {
          const {id,number} = props ?? {};

          return  deleteArtifactVersion(id,number,requestOptions)
        }






  return  { mutationFn, ...mutationOptions }}

    export type DeleteArtifactVersionMutationResult = NonNullable<Awaited<ReturnType<typeof deleteArtifactVersion>>>

    export type DeleteArtifactVersionMutationError = ErrorType<ErrorBody>
    export type DeleteArtifactVersionMutationVariables = {id: string;number: number}

    /**
 * Scope: write. The only version left can't be deleted.
 * @summary Delete a version of an artifact
 */
export const useDeleteArtifactVersion = <TError = ErrorType<ErrorBody>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof deleteArtifactVersion>>, TError,DeleteArtifactVersionMutationVariables, TContext>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient): UseMutationResult<
        Awaited<ReturnType<typeof deleteArtifactVersion>>,
        TError,
        DeleteArtifactVersionMutationVariables,
        TContext
      > => {
      return useMutation(getDeleteArtifactVersionMutationOptions(options), queryClient);
    }

export const getImportArtifactVersionUrl = (id: string,
    number: number,
    params: ImportArtifactVersionParams,) => {
  const normalizedParams = new URLSearchParams();

  Object.entries(params || {}).forEach(([key, value]) => {

    if (value !== undefined) {
      normalizedParams.append(key, value === null ? 'null' : String(value))
    }
  });

  const stringifiedParams = normalizedParams.toString();

  return stringifiedParams.length > 0 ? `/api/artifacts/${encodeURIComponent(String(id))}/versions/${encodeURIComponent(String(number))}?${stringifiedParams}` : `/api/artifacts/${encodeURIComponent(String(id))}/versions/${encodeURIComponent(String(number))}`
}

/**
 * Scope: admin, unrestricted. Creates the artifact, outside any repository, when it doesn't exist. Records no event. Takes the same request body as publishing an artifact.
 * @summary Import a version of an artifact with its IDs and dates
 */
export const importArtifactVersion = async (id: string,
    number: number,
    importArtifactVersionBody: Blob | string,
    params: ImportArtifactVersionParams, options?: Parameters<typeof orvalFetch>[1]): Promise<Artifact> => {

  return orvalFetch<Artifact>(getImportArtifactVersionUrl(id,number,params),
  {
    ...options,
    method: 'PUT'
    ,
    body: importArtifactVersionBody
  }
);}





export const getImportArtifactVersionMutationKey = () => ['importArtifactVersion'] as const;

export const getImportArtifactVersionMutationOptions = <TError = ErrorType<ErrorBody>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof importArtifactVersion>>, TError,ImportArtifactVersionMutationVariables, TContext>, request?: SecondParameter<typeof orvalFetch>}
): UseMutationOptions<Awaited<ReturnType<typeof importArtifactVersion>>, TError,ImportArtifactVersionMutationVariables, TContext> => {

const mutationKey = getImportArtifactVersionMutationKey();
const {mutation: mutationOptions, request: requestOptions} = options ?
      options.mutation && 'mutationKey' in options.mutation && options.mutation.mutationKey ?
      options
      : {...options, mutation: {...options.mutation, mutationKey}}
      : {mutation: { mutationKey, }, request: undefined};




      const mutationFn: MutationFunction<Awaited<ReturnType<typeof importArtifactVersion>>, ImportArtifactVersionMutationVariables> = (props) => {
          const {id,number,data,params} = props ?? {};

          return  importArtifactVersion(id,number,data,params,requestOptions)
        }






  return  { mutationFn, ...mutationOptions }}

    export type ImportArtifactVersionMutationResult = NonNullable<Awaited<ReturnType<typeof importArtifactVersion>>>
    export type ImportArtifactVersionMutationBody = Blob | string
    export type ImportArtifactVersionMutationError = ErrorType<ErrorBody>
    export type ImportArtifactVersionMutationVariables = {id: string;number: number;data: Blob | string;params: ImportArtifactVersionParams}

    /**
 * Scope: admin, unrestricted. Creates the artifact, outside any repository, when it doesn't exist. Records no event. Takes the same request body as publishing an artifact.
 * @summary Import a version of an artifact with its IDs and dates
 */
export const useImportArtifactVersion = <TError = ErrorType<ErrorBody>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof importArtifactVersion>>, TError,ImportArtifactVersionMutationVariables, TContext>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient): UseMutationResult<
        Awaited<ReturnType<typeof importArtifactVersion>>,
        TError,
        ImportArtifactVersionMutationVariables,
        TContext
      > => {
      return useMutation(getImportArtifactVersionMutationOptions(options), queryClient);
    }

export const getGetCodeStylesUrl = () => {




  return `/api/code.css`
}

/**
 * Scope: any.
 * @summary Read syntax highlighting styles for light and dark appearance
 */
export const getCodeStyles = async ( options?: Parameters<typeof orvalFetch>[1]): Promise<string> => {

  return orvalFetch<string>(getGetCodeStylesUrl(),
  {
    ...options,
    method: 'GET'


  }
);}





export const getGetCodeStylesQueryKey = () => {
    return [
    `/api/code.css`
    ] as const;
    }


export const getGetCodeStylesQueryOptions = <TData = Awaited<ReturnType<typeof getCodeStyles>>, TError = ErrorType<ErrorBody>>( options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof getCodeStyles>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
) => {

const {query: queryOptions, request: requestOptions} = options ?? {};

  const queryKey =  queryOptions?.queryKey ?? getGetCodeStylesQueryKey();



    const queryFn: QueryFunction<Awaited<ReturnType<typeof getCodeStyles>>> = ({ signal }) => getCodeStyles({ signal, ...requestOptions });





   return  { queryKey, queryFn, ...queryOptions} as UseQueryOptions<Awaited<ReturnType<typeof getCodeStyles>>, TError, TData> & { queryKey: DataTag<QueryKey, TData, TError> }
}

export type GetCodeStylesQueryResult = NonNullable<Awaited<ReturnType<typeof getCodeStyles>>>
export type GetCodeStylesQueryError = ErrorType<ErrorBody>


/**
 * Scope: any.
 * @summary Read syntax highlighting styles for light and dark appearance
 */
export function useGetCodeStyles<TData = Awaited<ReturnType<typeof getCodeStyles>>, TError = ErrorType<ErrorBody>>(
  options: { query:Partial<UseQueryOptions<Awaited<ReturnType<typeof getCodeStyles>>, TError, TData>> & Pick<
        DefinedInitialDataOptions<
          Awaited<ReturnType<typeof getCodeStyles>>,
          TError,
          Awaited<ReturnType<typeof getCodeStyles>>
        > , 'initialData'
      >, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  DefinedUseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: any.
 * @summary Read syntax highlighting styles for light and dark appearance
 */
export function useGetCodeStyles<TData = Awaited<ReturnType<typeof getCodeStyles>>, TError = ErrorType<ErrorBody>>(
  options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof getCodeStyles>>, TError, TData>> & Pick<
        UndefinedInitialDataOptions<
          Awaited<ReturnType<typeof getCodeStyles>>,
          TError,
          Awaited<ReturnType<typeof getCodeStyles>>
        > , 'initialData'
      >, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: any.
 * @summary Read syntax highlighting styles for light and dark appearance
 */
export function useGetCodeStyles<TData = Awaited<ReturnType<typeof getCodeStyles>>, TError = ErrorType<ErrorBody>>(
  options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof getCodeStyles>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: any.
 * @summary Read syntax highlighting styles for light and dark appearance
 */
export function useGetCodeStyles<TData = Awaited<ReturnType<typeof getCodeStyles>>, TError = ErrorType<ErrorBody>>(
  options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof getCodeStyles>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
 ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> } {

  const queryOptions = getGetCodeStylesQueryOptions(options)

  const query = useQuery(queryOptions, queryClient) as  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> };

  return withQueryKey(query, queryOptions.queryKey);
}







export const getListEventsUrl = (params?: ListEventsParams,) => {
  const normalizedParams = new URLSearchParams();

  Object.entries(params || {}).forEach(([key, value]) => {

    if (value !== undefined) {
      normalizedParams.append(key, value === null ? 'null' : String(value))
    }
  });

  const stringifiedParams = normalizedParams.toString();

  return stringifiedParams.length > 0 ? `/api/events?${stringifiedParams}` : `/api/events`
}

/**
 * Scope: read. Account events (tokens, keys) need an unrestricted token.
 * @summary List recent events
 */
export const listEvents = async (params?: ListEventsParams, options?: Parameters<typeof orvalFetch>[1]): Promise<Event[]> => {

  return orvalFetch<Event[]>(getListEventsUrl(params),
  {
    ...options,
    method: 'GET'


  }
);}





export const getListEventsQueryKey = (params?: ListEventsParams,) => {
    return [
    `/api/events`, ...(params ? [params] : [])
    ] as const;
    }


export const getListEventsQueryOptions = <TData = Awaited<ReturnType<typeof listEvents>>, TError = ErrorType<ErrorBody>>(params?: ListEventsParams, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof listEvents>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
) => {

const {query: queryOptions, request: requestOptions} = options ?? {};

  const queryKey =  queryOptions?.queryKey ?? getListEventsQueryKey(params);



    const queryFn: QueryFunction<Awaited<ReturnType<typeof listEvents>>> = ({ signal }) => listEvents(params, { signal, ...requestOptions });





   return  { queryKey, queryFn, ...queryOptions} as UseQueryOptions<Awaited<ReturnType<typeof listEvents>>, TError, TData> & { queryKey: DataTag<QueryKey, TData, TError> }
}

export type ListEventsQueryResult = NonNullable<Awaited<ReturnType<typeof listEvents>>>
export type ListEventsQueryError = ErrorType<ErrorBody>


/**
 * Scope: read. Account events (tokens, keys) need an unrestricted token.
 * @summary List recent events
 */
export function useListEvents<TData = Awaited<ReturnType<typeof listEvents>>, TError = ErrorType<ErrorBody>>(
 params: undefined |  ListEventsParams, options: { query:Partial<UseQueryOptions<Awaited<ReturnType<typeof listEvents>>, TError, TData>> & Pick<
        DefinedInitialDataOptions<
          Awaited<ReturnType<typeof listEvents>>,
          TError,
          Awaited<ReturnType<typeof listEvents>>
        > , 'initialData'
      >, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  DefinedUseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: read. Account events (tokens, keys) need an unrestricted token.
 * @summary List recent events
 */
export function useListEvents<TData = Awaited<ReturnType<typeof listEvents>>, TError = ErrorType<ErrorBody>>(
 params?: ListEventsParams, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof listEvents>>, TError, TData>> & Pick<
        UndefinedInitialDataOptions<
          Awaited<ReturnType<typeof listEvents>>,
          TError,
          Awaited<ReturnType<typeof listEvents>>
        > , 'initialData'
      >, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: read. Account events (tokens, keys) need an unrestricted token.
 * @summary List recent events
 */
export function useListEvents<TData = Awaited<ReturnType<typeof listEvents>>, TError = ErrorType<ErrorBody>>(
 params?: ListEventsParams, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof listEvents>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: read. Account events (tokens, keys) need an unrestricted token.
 * @summary List recent events
 */
export function useListEvents<TData = Awaited<ReturnType<typeof listEvents>>, TError = ErrorType<ErrorBody>>(
 params?: ListEventsParams, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof listEvents>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
 ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> } {

  const queryOptions = getListEventsQueryOptions(params,options)

  const query = useQuery(queryOptions, queryClient) as  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> };

  return withQueryKey(query, queryOptions.queryKey);
}







export const getListKeysUrl = () => {




  return `/api/keys`
}

/**
 * Scope: read, unrestricted.
 * @summary List the caller's SSH keys
 */
export const listKeys = async ( options?: Parameters<typeof orvalFetch>[1]): Promise<Key[]> => {

  return orvalFetch<Key[]>(getListKeysUrl(),
  {
    ...options,
    method: 'GET'


  }
);}





export const getListKeysQueryKey = () => {
    return [
    `/api/keys`
    ] as const;
    }


export const getListKeysQueryOptions = <TData = Awaited<ReturnType<typeof listKeys>>, TError = ErrorType<ErrorBody>>( options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof listKeys>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
) => {

const {query: queryOptions, request: requestOptions} = options ?? {};

  const queryKey =  queryOptions?.queryKey ?? getListKeysQueryKey();



    const queryFn: QueryFunction<Awaited<ReturnType<typeof listKeys>>> = ({ signal }) => listKeys({ signal, ...requestOptions });





   return  { queryKey, queryFn, ...queryOptions} as UseQueryOptions<Awaited<ReturnType<typeof listKeys>>, TError, TData> & { queryKey: DataTag<QueryKey, TData, TError> }
}

export type ListKeysQueryResult = NonNullable<Awaited<ReturnType<typeof listKeys>>>
export type ListKeysQueryError = ErrorType<ErrorBody>


/**
 * Scope: read, unrestricted.
 * @summary List the caller's SSH keys
 */
export function useListKeys<TData = Awaited<ReturnType<typeof listKeys>>, TError = ErrorType<ErrorBody>>(
  options: { query:Partial<UseQueryOptions<Awaited<ReturnType<typeof listKeys>>, TError, TData>> & Pick<
        DefinedInitialDataOptions<
          Awaited<ReturnType<typeof listKeys>>,
          TError,
          Awaited<ReturnType<typeof listKeys>>
        > , 'initialData'
      >, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  DefinedUseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: read, unrestricted.
 * @summary List the caller's SSH keys
 */
export function useListKeys<TData = Awaited<ReturnType<typeof listKeys>>, TError = ErrorType<ErrorBody>>(
  options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof listKeys>>, TError, TData>> & Pick<
        UndefinedInitialDataOptions<
          Awaited<ReturnType<typeof listKeys>>,
          TError,
          Awaited<ReturnType<typeof listKeys>>
        > , 'initialData'
      >, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: read, unrestricted.
 * @summary List the caller's SSH keys
 */
export function useListKeys<TData = Awaited<ReturnType<typeof listKeys>>, TError = ErrorType<ErrorBody>>(
  options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof listKeys>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: read, unrestricted.
 * @summary List the caller's SSH keys
 */
export function useListKeys<TData = Awaited<ReturnType<typeof listKeys>>, TError = ErrorType<ErrorBody>>(
  options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof listKeys>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
 ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> } {

  const queryOptions = getListKeysQueryOptions(options)

  const query = useQuery(queryOptions, queryClient) as  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> };

  return withQueryKey(query, queryOptions.queryKey);
}







export const getCreateKeyUrl = () => {




  return `/api/keys`
}

/**
 * Scope: admin, unrestricted. Signing keys verify commit and tag signatures.
 * @summary Register an SSH signing key
 */
export const createKey = async (createKeyRequest: CreateKeyRequest, options?: Parameters<typeof orvalFetch>[1]): Promise<Key> => {

    const getHeaders = (h?: NonNullable<RequestInit['headers']>): Record<string, string | readonly string[]> => {
    if (!h) return {};
    if (h instanceof Headers) return Object.fromEntries(h.entries());
    if (Symbol.iterator in h) {
      return Object.fromEntries(
        Array.from(h as Iterable<Iterable<string>>, (entry) => Array.from(entry) as [string, string]),
      );
    }
    const headers: Record<string, string | readonly string[]> = {};
    for (const [name, value] of Object.entries<string | readonly string[] | undefined>(h)) {
      if (value !== undefined) headers[name] = value;
    }
    return headers;
  };
return orvalFetch<Key>(getCreateKeyUrl(),
  {
    ...options,
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...getHeaders(options?.headers) },
    body: JSON.stringify(createKeyRequest)
  }
);}





export const getCreateKeyMutationKey = () => ['createKey'] as const;

export const getCreateKeyMutationOptions = <TError = ErrorType<ErrorBody>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof createKey>>, TError,CreateKeyMutationVariables, TContext>, request?: SecondParameter<typeof orvalFetch>}
): UseMutationOptions<Awaited<ReturnType<typeof createKey>>, TError,CreateKeyMutationVariables, TContext> => {

const mutationKey = getCreateKeyMutationKey();
const {mutation: mutationOptions, request: requestOptions} = options ?
      options.mutation && 'mutationKey' in options.mutation && options.mutation.mutationKey ?
      options
      : {...options, mutation: {...options.mutation, mutationKey}}
      : {mutation: { mutationKey, }, request: undefined};




      const mutationFn: MutationFunction<Awaited<ReturnType<typeof createKey>>, CreateKeyMutationVariables> = (props) => {
          const {data} = props ?? {};

          return  createKey(data,requestOptions)
        }






  return  { mutationFn, ...mutationOptions }}

    export type CreateKeyMutationResult = NonNullable<Awaited<ReturnType<typeof createKey>>>
    export type CreateKeyMutationBody = CreateKeyRequest
    export type CreateKeyMutationError = ErrorType<ErrorBody>
    export type CreateKeyMutationVariables = {data: CreateKeyRequest}

    /**
 * Scope: admin, unrestricted. Signing keys verify commit and tag signatures.
 * @summary Register an SSH signing key
 */
export const useCreateKey = <TError = ErrorType<ErrorBody>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof createKey>>, TError,CreateKeyMutationVariables, TContext>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient): UseMutationResult<
        Awaited<ReturnType<typeof createKey>>,
        TError,
        CreateKeyMutationVariables,
        TContext
      > => {
      return useMutation(getCreateKeyMutationOptions(options), queryClient);
    }

export const getDeleteKeyUrl = (id: number,) => {




  return `/api/keys/${encodeURIComponent(String(id))}`
}

/**
 * Scope: admin, unrestricted.
 * @summary Delete an SSH key
 */
export const deleteKey = async (id: number, options?: Parameters<typeof orvalFetch>[1]): Promise<DeletedID> => {

  return orvalFetch<DeletedID>(getDeleteKeyUrl(id),
  {
    ...options,
    method: 'DELETE'


  }
);}





export const getDeleteKeyMutationKey = () => ['deleteKey'] as const;

export const getDeleteKeyMutationOptions = <TError = ErrorType<ErrorBody>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof deleteKey>>, TError,DeleteKeyMutationVariables, TContext>, request?: SecondParameter<typeof orvalFetch>}
): UseMutationOptions<Awaited<ReturnType<typeof deleteKey>>, TError,DeleteKeyMutationVariables, TContext> => {

const mutationKey = getDeleteKeyMutationKey();
const {mutation: mutationOptions, request: requestOptions} = options ?
      options.mutation && 'mutationKey' in options.mutation && options.mutation.mutationKey ?
      options
      : {...options, mutation: {...options.mutation, mutationKey}}
      : {mutation: { mutationKey, }, request: undefined};




      const mutationFn: MutationFunction<Awaited<ReturnType<typeof deleteKey>>, DeleteKeyMutationVariables> = (props) => {
          const {id} = props ?? {};

          return  deleteKey(id,requestOptions)
        }






  return  { mutationFn, ...mutationOptions }}

    export type DeleteKeyMutationResult = NonNullable<Awaited<ReturnType<typeof deleteKey>>>

    export type DeleteKeyMutationError = ErrorType<ErrorBody>
    export type DeleteKeyMutationVariables = {id: number}

    /**
 * Scope: admin, unrestricted.
 * @summary Delete an SSH key
 */
export const useDeleteKey = <TError = ErrorType<ErrorBody>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof deleteKey>>, TError,DeleteKeyMutationVariables, TContext>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient): UseMutationResult<
        Awaited<ReturnType<typeof deleteKey>>,
        TError,
        DeleteKeyMutationVariables,
        TContext
      > => {
      return useMutation(getDeleteKeyMutationOptions(options), queryClient);
    }

export const getListMachinesUrl = () => {




  return `/api/machines`
}

/**
 * Scope: read, unrestricted.
 * @summary List the machines that start issues
 */
export const listMachines = async ( options?: Parameters<typeof orvalFetch>[1]): Promise<Machine[]> => {

  return orvalFetch<Machine[]>(getListMachinesUrl(),
  {
    ...options,
    method: 'GET'


  }
);}





export const getListMachinesQueryKey = () => {
    return [
    `/api/machines`
    ] as const;
    }


export const getListMachinesQueryOptions = <TData = Awaited<ReturnType<typeof listMachines>>, TError = ErrorType<ErrorBody>>( options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof listMachines>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
) => {

const {query: queryOptions, request: requestOptions} = options ?? {};

  const queryKey =  queryOptions?.queryKey ?? getListMachinesQueryKey();



    const queryFn: QueryFunction<Awaited<ReturnType<typeof listMachines>>> = ({ signal }) => listMachines({ signal, ...requestOptions });





   return  { queryKey, queryFn, ...queryOptions} as UseQueryOptions<Awaited<ReturnType<typeof listMachines>>, TError, TData> & { queryKey: DataTag<QueryKey, TData, TError> }
}

export type ListMachinesQueryResult = NonNullable<Awaited<ReturnType<typeof listMachines>>>
export type ListMachinesQueryError = ErrorType<ErrorBody>


/**
 * Scope: read, unrestricted.
 * @summary List the machines that start issues
 */
export function useListMachines<TData = Awaited<ReturnType<typeof listMachines>>, TError = ErrorType<ErrorBody>>(
  options: { query:Partial<UseQueryOptions<Awaited<ReturnType<typeof listMachines>>, TError, TData>> & Pick<
        DefinedInitialDataOptions<
          Awaited<ReturnType<typeof listMachines>>,
          TError,
          Awaited<ReturnType<typeof listMachines>>
        > , 'initialData'
      >, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  DefinedUseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: read, unrestricted.
 * @summary List the machines that start issues
 */
export function useListMachines<TData = Awaited<ReturnType<typeof listMachines>>, TError = ErrorType<ErrorBody>>(
  options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof listMachines>>, TError, TData>> & Pick<
        UndefinedInitialDataOptions<
          Awaited<ReturnType<typeof listMachines>>,
          TError,
          Awaited<ReturnType<typeof listMachines>>
        > , 'initialData'
      >, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: read, unrestricted.
 * @summary List the machines that start issues
 */
export function useListMachines<TData = Awaited<ReturnType<typeof listMachines>>, TError = ErrorType<ErrorBody>>(
  options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof listMachines>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: read, unrestricted.
 * @summary List the machines that start issues
 */
export function useListMachines<TData = Awaited<ReturnType<typeof listMachines>>, TError = ErrorType<ErrorBody>>(
  options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof listMachines>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
 ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> } {

  const queryOptions = getListMachinesQueryOptions(options)

  const query = useQuery(queryOptions, queryClient) as  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> };

  return withQueryKey(query, queryOptions.queryKey);
}







export const getReportMachineUrl = (machine: string,) => {




  return `/api/machines/${encodeURIComponent(String(machine))}`
}

/**
 * Scope: write, unrestricted, from that machine: its name in Lyra-Machine. Starting an issue there can then choose one of the agents and models, and the pages of those repositories offer to ask an agent there.
 * @summary Say which agents a machine can start, and for which repositories
 */
export const reportMachine = async (machine: string,
    reportMachineRequest: ReportMachineRequest, options?: Parameters<typeof orvalFetch>[1]): Promise<Machine> => {

    const getHeaders = (h?: NonNullable<RequestInit['headers']>): Record<string, string | readonly string[]> => {
    if (!h) return {};
    if (h instanceof Headers) return Object.fromEntries(h.entries());
    if (Symbol.iterator in h) {
      return Object.fromEntries(
        Array.from(h as Iterable<Iterable<string>>, (entry) => Array.from(entry) as [string, string]),
      );
    }
    const headers: Record<string, string | readonly string[]> = {};
    for (const [name, value] of Object.entries<string | readonly string[] | undefined>(h)) {
      if (value !== undefined) headers[name] = value;
    }
    return headers;
  };
return orvalFetch<Machine>(getReportMachineUrl(machine),
  {
    ...options,
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', ...getHeaders(options?.headers) },
    body: JSON.stringify(reportMachineRequest)
  }
);}





export const getReportMachineMutationKey = () => ['reportMachine'] as const;

export const getReportMachineMutationOptions = <TError = ErrorType<ErrorBody>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof reportMachine>>, TError,ReportMachineMutationVariables, TContext>, request?: SecondParameter<typeof orvalFetch>}
): UseMutationOptions<Awaited<ReturnType<typeof reportMachine>>, TError,ReportMachineMutationVariables, TContext> => {

const mutationKey = getReportMachineMutationKey();
const {mutation: mutationOptions, request: requestOptions} = options ?
      options.mutation && 'mutationKey' in options.mutation && options.mutation.mutationKey ?
      options
      : {...options, mutation: {...options.mutation, mutationKey}}
      : {mutation: { mutationKey, }, request: undefined};




      const mutationFn: MutationFunction<Awaited<ReturnType<typeof reportMachine>>, ReportMachineMutationVariables> = (props) => {
          const {machine,data} = props ?? {};

          return  reportMachine(machine,data,requestOptions)
        }






  return  { mutationFn, ...mutationOptions }}

    export type ReportMachineMutationResult = NonNullable<Awaited<ReturnType<typeof reportMachine>>>
    export type ReportMachineMutationBody = ReportMachineRequest
    export type ReportMachineMutationError = ErrorType<ErrorBody>
    export type ReportMachineMutationVariables = {machine: string;data: ReportMachineRequest}

    /**
 * Scope: write, unrestricted, from that machine: its name in Lyra-Machine. Starting an issue there can then choose one of the agents and models, and the pages of those repositories offer to ask an agent there.
 * @summary Say which agents a machine can start, and for which repositories
 */
export const useReportMachine = <TError = ErrorType<ErrorBody>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof reportMachine>>, TError,ReportMachineMutationVariables, TContext>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient): UseMutationResult<
        Awaited<ReturnType<typeof reportMachine>>,
        TError,
        ReportMachineMutationVariables,
        TContext
      > => {
      return useMutation(getReportMachineMutationOptions(options), queryClient);
    }

export const getListWantedChatsUrl = (machine: string,) => {




  return `/api/machines/${encodeURIComponent(String(machine))}/chats`
}

/**
 * Scope: write, unrestricted, from that machine. They hold the claims of open issues or opened pull requests that are still open.
 * @summary List the machine's chats that Lyra shows
 */
export const listWantedChats = async (machine: string, options?: Parameters<typeof orvalFetch>[1]): Promise<string[]> => {

  return orvalFetch<string[]>(getListWantedChatsUrl(machine),
  {
    ...options,
    method: 'GET'


  }
);}





export const getListWantedChatsQueryKey = (machine: string,) => {
    return [
    `/api/machines/${machine}/chats`
    ] as const;
    }


export const getListWantedChatsQueryOptions = <TData = Awaited<ReturnType<typeof listWantedChats>>, TError = ErrorType<ErrorBody>>(machine: string, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof listWantedChats>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
) => {

const {query: queryOptions, request: requestOptions} = options ?? {};

  const queryKey =  queryOptions?.queryKey ?? getListWantedChatsQueryKey(machine);



    const queryFn: QueryFunction<Awaited<ReturnType<typeof listWantedChats>>> = ({ signal }) => listWantedChats(machine, { signal, ...requestOptions });





   return  { queryKey, queryFn, enabled: machine !== null && machine !== undefined, ...queryOptions} as UseQueryOptions<Awaited<ReturnType<typeof listWantedChats>>, TError, TData> & { queryKey: DataTag<QueryKey, TData, TError> }
}

export type ListWantedChatsQueryResult = NonNullable<Awaited<ReturnType<typeof listWantedChats>>>
export type ListWantedChatsQueryError = ErrorType<ErrorBody>


/**
 * Scope: write, unrestricted, from that machine. They hold the claims of open issues or opened pull requests that are still open.
 * @summary List the machine's chats that Lyra shows
 */
export function useListWantedChats<TData = Awaited<ReturnType<typeof listWantedChats>>, TError = ErrorType<ErrorBody>>(
 machine: string, options: { query:Partial<UseQueryOptions<Awaited<ReturnType<typeof listWantedChats>>, TError, TData>> & Pick<
        DefinedInitialDataOptions<
          Awaited<ReturnType<typeof listWantedChats>>,
          TError,
          Awaited<ReturnType<typeof listWantedChats>>
        > , 'initialData'
      >, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  DefinedUseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: write, unrestricted, from that machine. They hold the claims of open issues or opened pull requests that are still open.
 * @summary List the machine's chats that Lyra shows
 */
export function useListWantedChats<TData = Awaited<ReturnType<typeof listWantedChats>>, TError = ErrorType<ErrorBody>>(
 machine: string, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof listWantedChats>>, TError, TData>> & Pick<
        UndefinedInitialDataOptions<
          Awaited<ReturnType<typeof listWantedChats>>,
          TError,
          Awaited<ReturnType<typeof listWantedChats>>
        > , 'initialData'
      >, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: write, unrestricted, from that machine. They hold the claims of open issues or opened pull requests that are still open.
 * @summary List the machine's chats that Lyra shows
 */
export function useListWantedChats<TData = Awaited<ReturnType<typeof listWantedChats>>, TError = ErrorType<ErrorBody>>(
 machine: string, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof listWantedChats>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: write, unrestricted, from that machine. They hold the claims of open issues or opened pull requests that are still open.
 * @summary List the machine's chats that Lyra shows
 */
export function useListWantedChats<TData = Awaited<ReturnType<typeof listWantedChats>>, TError = ErrorType<ErrorBody>>(
 machine: string, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof listWantedChats>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
 ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> } {

  const queryOptions = getListWantedChatsQueryOptions(machine,options)

  const query = useQuery(queryOptions, queryClient) as  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> };

  return withQueryKey(query, queryOptions.queryKey);
}







export const getReportChatsUrl = (machine: string,) => {




  return `/api/machines/${encodeURIComponent(String(machine))}/chats`
}

/**
 * Scope: write, unrestricted, from that machine. Replaces its last report. Chats that Lyra doesn't show are dropped.
 * @summary Say what the machine's chats are doing
 */
export const reportChats = async (machine: string,
    chatReport: ChatReport[], options?: Parameters<typeof orvalFetch>[1]): Promise<string[]> => {

    const getHeaders = (h?: NonNullable<RequestInit['headers']>): Record<string, string | readonly string[]> => {
    if (!h) return {};
    if (h instanceof Headers) return Object.fromEntries(h.entries());
    if (Symbol.iterator in h) {
      return Object.fromEntries(
        Array.from(h as Iterable<Iterable<string>>, (entry) => Array.from(entry) as [string, string]),
      );
    }
    const headers: Record<string, string | readonly string[]> = {};
    for (const [name, value] of Object.entries<string | readonly string[] | undefined>(h)) {
      if (value !== undefined) headers[name] = value;
    }
    return headers;
  };
return orvalFetch<string[]>(getReportChatsUrl(machine),
  {
    ...options,
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', ...getHeaders(options?.headers) },
    body: JSON.stringify(chatReport)
  }
);}





export const getReportChatsMutationKey = () => ['reportChats'] as const;

export const getReportChatsMutationOptions = <TError = ErrorType<ErrorBody>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof reportChats>>, TError,ReportChatsMutationVariables, TContext>, request?: SecondParameter<typeof orvalFetch>}
): UseMutationOptions<Awaited<ReturnType<typeof reportChats>>, TError,ReportChatsMutationVariables, TContext> => {

const mutationKey = getReportChatsMutationKey();
const {mutation: mutationOptions, request: requestOptions} = options ?
      options.mutation && 'mutationKey' in options.mutation && options.mutation.mutationKey ?
      options
      : {...options, mutation: {...options.mutation, mutationKey}}
      : {mutation: { mutationKey, }, request: undefined};




      const mutationFn: MutationFunction<Awaited<ReturnType<typeof reportChats>>, ReportChatsMutationVariables> = (props) => {
          const {machine,data} = props ?? {};

          return  reportChats(machine,data,requestOptions)
        }






  return  { mutationFn, ...mutationOptions }}

    export type ReportChatsMutationResult = NonNullable<Awaited<ReturnType<typeof reportChats>>>
    export type ReportChatsMutationBody = ChatReport[]
    export type ReportChatsMutationError = ErrorType<ErrorBody>
    export type ReportChatsMutationVariables = {machine: string;data: ChatReport[]}

    /**
 * Scope: write, unrestricted, from that machine. Replaces its last report. Chats that Lyra doesn't show are dropped.
 * @summary Say what the machine's chats are doing
 */
export const useReportChats = <TError = ErrorType<ErrorBody>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof reportChats>>, TError,ReportChatsMutationVariables, TContext>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient): UseMutationResult<
        Awaited<ReturnType<typeof reportChats>>,
        TError,
        ReportChatsMutationVariables,
        TContext
      > => {
      return useMutation(getReportChatsMutationOptions(options), queryClient);
    }

export const getRenderMarkdownUrl = () => {




  return `/api/markdown`
}

/**
 * Scope: any. This read-only operation remains available during maintenance.
 * @summary Preview sanitized Markdown
 */
export const renderMarkdown = async (markdownRequest: MarkdownRequest, options?: Parameters<typeof orvalFetch>[1]): Promise<RenderedMarkdown> => {

    const getHeaders = (h?: NonNullable<RequestInit['headers']>): Record<string, string | readonly string[]> => {
    if (!h) return {};
    if (h instanceof Headers) return Object.fromEntries(h.entries());
    if (Symbol.iterator in h) {
      return Object.fromEntries(
        Array.from(h as Iterable<Iterable<string>>, (entry) => Array.from(entry) as [string, string]),
      );
    }
    const headers: Record<string, string | readonly string[]> = {};
    for (const [name, value] of Object.entries<string | readonly string[] | undefined>(h)) {
      if (value !== undefined) headers[name] = value;
    }
    return headers;
  };
return orvalFetch<RenderedMarkdown>(getRenderMarkdownUrl(),
  {
    ...options,
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...getHeaders(options?.headers) },
    body: JSON.stringify(markdownRequest)
  }
);}





export const getRenderMarkdownQueryKey = (markdownRequest?: MarkdownRequest,) => {
    return [
    'POST', `/api/markdown`, markdownRequest
    ] as const;
    }


export const getRenderMarkdownQueryOptions = <TData = Awaited<ReturnType<typeof renderMarkdown>>, TError = ErrorType<ErrorBody>>(markdownRequest: MarkdownRequest, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof renderMarkdown>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
) => {

const {query: queryOptions, request: requestOptions} = options ?? {};

  const queryKey =  queryOptions?.queryKey ?? getRenderMarkdownQueryKey(markdownRequest);



    const queryFn: QueryFunction<Awaited<ReturnType<typeof renderMarkdown>>> = ({ signal }) => renderMarkdown(markdownRequest, { signal, ...requestOptions });





   return  { queryKey, queryFn, ...queryOptions} as UseQueryOptions<Awaited<ReturnType<typeof renderMarkdown>>, TError, TData> & { queryKey: DataTag<QueryKey, TData, TError> }
}

export type RenderMarkdownQueryResult = NonNullable<Awaited<ReturnType<typeof renderMarkdown>>>
export type RenderMarkdownQueryError = ErrorType<ErrorBody>


/**
 * Scope: any. This read-only operation remains available during maintenance.
 * @summary Preview sanitized Markdown
 */
export function useRenderMarkdown<TData = Awaited<ReturnType<typeof renderMarkdown>>, TError = ErrorType<ErrorBody>>(
 markdownRequest: MarkdownRequest, options: { query:Partial<UseQueryOptions<Awaited<ReturnType<typeof renderMarkdown>>, TError, TData>> & Pick<
        DefinedInitialDataOptions<
          Awaited<ReturnType<typeof renderMarkdown>>,
          TError,
          Awaited<ReturnType<typeof renderMarkdown>>
        > , 'initialData'
      >, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  DefinedUseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: any. This read-only operation remains available during maintenance.
 * @summary Preview sanitized Markdown
 */
export function useRenderMarkdown<TData = Awaited<ReturnType<typeof renderMarkdown>>, TError = ErrorType<ErrorBody>>(
 markdownRequest: MarkdownRequest, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof renderMarkdown>>, TError, TData>> & Pick<
        UndefinedInitialDataOptions<
          Awaited<ReturnType<typeof renderMarkdown>>,
          TError,
          Awaited<ReturnType<typeof renderMarkdown>>
        > , 'initialData'
      >, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: any. This read-only operation remains available during maintenance.
 * @summary Preview sanitized Markdown
 */
export function useRenderMarkdown<TData = Awaited<ReturnType<typeof renderMarkdown>>, TError = ErrorType<ErrorBody>>(
 markdownRequest: MarkdownRequest, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof renderMarkdown>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: any. This read-only operation remains available during maintenance.
 * @summary Preview sanitized Markdown
 */
export function useRenderMarkdown<TData = Awaited<ReturnType<typeof renderMarkdown>>, TError = ErrorType<ErrorBody>>(
 markdownRequest: MarkdownRequest, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof renderMarkdown>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
 ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> } {

  const queryOptions = getRenderMarkdownQueryOptions(markdownRequest,options)

  const query = useQuery(queryOptions, queryClient) as  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> };

  return withQueryKey(query, queryOptions.queryKey);
}







export const getGetMeUrl = () => {




  return `/api/me`
}

/**
 * Scope: any.
 * @summary The caller's identity
 */
export const getMe = async ( options?: Parameters<typeof orvalFetch>[1]): Promise<MeView> => {

  return orvalFetch<MeView>(getGetMeUrl(),
  {
    ...options,
    method: 'GET'


  }
);}





export const getGetMeQueryKey = () => {
    return [
    `/api/me`
    ] as const;
    }


export const getGetMeQueryOptions = <TData = Awaited<ReturnType<typeof getMe>>, TError = ErrorType<ErrorBody>>( options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof getMe>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
) => {

const {query: queryOptions, request: requestOptions} = options ?? {};

  const queryKey =  queryOptions?.queryKey ?? getGetMeQueryKey();



    const queryFn: QueryFunction<Awaited<ReturnType<typeof getMe>>> = ({ signal }) => getMe({ signal, ...requestOptions });





   return  { queryKey, queryFn, ...queryOptions} as UseQueryOptions<Awaited<ReturnType<typeof getMe>>, TError, TData> & { queryKey: DataTag<QueryKey, TData, TError> }
}

export type GetMeQueryResult = NonNullable<Awaited<ReturnType<typeof getMe>>>
export type GetMeQueryError = ErrorType<ErrorBody>


/**
 * Scope: any.
 * @summary The caller's identity
 */
export function useGetMe<TData = Awaited<ReturnType<typeof getMe>>, TError = ErrorType<ErrorBody>>(
  options: { query:Partial<UseQueryOptions<Awaited<ReturnType<typeof getMe>>, TError, TData>> & Pick<
        DefinedInitialDataOptions<
          Awaited<ReturnType<typeof getMe>>,
          TError,
          Awaited<ReturnType<typeof getMe>>
        > , 'initialData'
      >, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  DefinedUseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: any.
 * @summary The caller's identity
 */
export function useGetMe<TData = Awaited<ReturnType<typeof getMe>>, TError = ErrorType<ErrorBody>>(
  options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof getMe>>, TError, TData>> & Pick<
        UndefinedInitialDataOptions<
          Awaited<ReturnType<typeof getMe>>,
          TError,
          Awaited<ReturnType<typeof getMe>>
        > , 'initialData'
      >, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: any.
 * @summary The caller's identity
 */
export function useGetMe<TData = Awaited<ReturnType<typeof getMe>>, TError = ErrorType<ErrorBody>>(
  options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof getMe>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: any.
 * @summary The caller's identity
 */
export function useGetMe<TData = Awaited<ReturnType<typeof getMe>>, TError = ErrorType<ErrorBody>>(
  options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof getMe>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
 ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> } {

  const queryOptions = getGetMeQueryOptions(options)

  const query = useQuery(queryOptions, queryClient) as  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> };

  return withQueryKey(query, queryOptions.queryKey);
}







export const getListOwnersUrl = () => {




  return `/api/owners`
}

/**
 * Scope: any.
 * @summary List owners with the repositories the caller can read
 */
export const listOwners = async ( options?: Parameters<typeof orvalFetch>[1]): Promise<OwnerGroup[]> => {

  return orvalFetch<OwnerGroup[]>(getListOwnersUrl(),
  {
    ...options,
    method: 'GET'


  }
);}





export const getListOwnersQueryKey = () => {
    return [
    `/api/owners`
    ] as const;
    }


export const getListOwnersQueryOptions = <TData = Awaited<ReturnType<typeof listOwners>>, TError = ErrorType<ErrorBody>>( options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof listOwners>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
) => {

const {query: queryOptions, request: requestOptions} = options ?? {};

  const queryKey =  queryOptions?.queryKey ?? getListOwnersQueryKey();



    const queryFn: QueryFunction<Awaited<ReturnType<typeof listOwners>>> = ({ signal }) => listOwners({ signal, ...requestOptions });





   return  { queryKey, queryFn, ...queryOptions} as UseQueryOptions<Awaited<ReturnType<typeof listOwners>>, TError, TData> & { queryKey: DataTag<QueryKey, TData, TError> }
}

export type ListOwnersQueryResult = NonNullable<Awaited<ReturnType<typeof listOwners>>>
export type ListOwnersQueryError = ErrorType<ErrorBody>


/**
 * Scope: any.
 * @summary List owners with the repositories the caller can read
 */
export function useListOwners<TData = Awaited<ReturnType<typeof listOwners>>, TError = ErrorType<ErrorBody>>(
  options: { query:Partial<UseQueryOptions<Awaited<ReturnType<typeof listOwners>>, TError, TData>> & Pick<
        DefinedInitialDataOptions<
          Awaited<ReturnType<typeof listOwners>>,
          TError,
          Awaited<ReturnType<typeof listOwners>>
        > , 'initialData'
      >, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  DefinedUseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: any.
 * @summary List owners with the repositories the caller can read
 */
export function useListOwners<TData = Awaited<ReturnType<typeof listOwners>>, TError = ErrorType<ErrorBody>>(
  options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof listOwners>>, TError, TData>> & Pick<
        UndefinedInitialDataOptions<
          Awaited<ReturnType<typeof listOwners>>,
          TError,
          Awaited<ReturnType<typeof listOwners>>
        > , 'initialData'
      >, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: any.
 * @summary List owners with the repositories the caller can read
 */
export function useListOwners<TData = Awaited<ReturnType<typeof listOwners>>, TError = ErrorType<ErrorBody>>(
  options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof listOwners>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: any.
 * @summary List owners with the repositories the caller can read
 */
export function useListOwners<TData = Awaited<ReturnType<typeof listOwners>>, TError = ErrorType<ErrorBody>>(
  options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof listOwners>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
 ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> } {

  const queryOptions = getListOwnersQueryOptions(options)

  const query = useQuery(queryOptions, queryClient) as  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> };

  return withQueryKey(query, queryOptions.queryKey);
}







export const getCreateOwnerUrl = () => {




  return `/api/owners`
}

/**
 * Scope: admin, unrestricted.
 * @summary Create an owner
 */
export const createOwner = async (createOwnerRequest: CreateOwnerRequest, options?: Parameters<typeof orvalFetch>[1]): Promise<OwnerWrite> => {

    const getHeaders = (h?: NonNullable<RequestInit['headers']>): Record<string, string | readonly string[]> => {
    if (!h) return {};
    if (h instanceof Headers) return Object.fromEntries(h.entries());
    if (Symbol.iterator in h) {
      return Object.fromEntries(
        Array.from(h as Iterable<Iterable<string>>, (entry) => Array.from(entry) as [string, string]),
      );
    }
    const headers: Record<string, string | readonly string[]> = {};
    for (const [name, value] of Object.entries<string | readonly string[] | undefined>(h)) {
      if (value !== undefined) headers[name] = value;
    }
    return headers;
  };
return orvalFetch<OwnerWrite>(getCreateOwnerUrl(),
  {
    ...options,
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...getHeaders(options?.headers) },
    body: JSON.stringify(createOwnerRequest)
  }
);}





export const getCreateOwnerMutationKey = () => ['createOwner'] as const;

export const getCreateOwnerMutationOptions = <TError = ErrorType<ErrorBody>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof createOwner>>, TError,CreateOwnerMutationVariables, TContext>, request?: SecondParameter<typeof orvalFetch>}
): UseMutationOptions<Awaited<ReturnType<typeof createOwner>>, TError,CreateOwnerMutationVariables, TContext> => {

const mutationKey = getCreateOwnerMutationKey();
const {mutation: mutationOptions, request: requestOptions} = options ?
      options.mutation && 'mutationKey' in options.mutation && options.mutation.mutationKey ?
      options
      : {...options, mutation: {...options.mutation, mutationKey}}
      : {mutation: { mutationKey, }, request: undefined};




      const mutationFn: MutationFunction<Awaited<ReturnType<typeof createOwner>>, CreateOwnerMutationVariables> = (props) => {
          const {data} = props ?? {};

          return  createOwner(data,requestOptions)
        }






  return  { mutationFn, ...mutationOptions }}

    export type CreateOwnerMutationResult = NonNullable<Awaited<ReturnType<typeof createOwner>>>
    export type CreateOwnerMutationBody = CreateOwnerRequest
    export type CreateOwnerMutationError = ErrorType<ErrorBody>
    export type CreateOwnerMutationVariables = {data: CreateOwnerRequest}

    /**
 * Scope: admin, unrestricted.
 * @summary Create an owner
 */
export const useCreateOwner = <TError = ErrorType<ErrorBody>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof createOwner>>, TError,CreateOwnerMutationVariables, TContext>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient): UseMutationResult<
        Awaited<ReturnType<typeof createOwner>>,
        TError,
        CreateOwnerMutationVariables,
        TContext
      > => {
      return useMutation(getCreateOwnerMutationOptions(options), queryClient);
    }

export const getDeleteOwnerUrl = (owner: string,) => {




  return `/api/owners/${encodeURIComponent(String(owner))}`
}

/**
 * Scope: admin, unrestricted.
 * @summary Delete an owner that has no repositories
 */
export const deleteOwner = async (owner: string, options?: Parameters<typeof orvalFetch>[1]): Promise<DeletedWithEvent> => {

  return orvalFetch<DeletedWithEvent>(getDeleteOwnerUrl(owner),
  {
    ...options,
    method: 'DELETE'


  }
);}





export const getDeleteOwnerMutationKey = () => ['deleteOwner'] as const;

export const getDeleteOwnerMutationOptions = <TError = ErrorType<ErrorBody>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof deleteOwner>>, TError,DeleteOwnerMutationVariables, TContext>, request?: SecondParameter<typeof orvalFetch>}
): UseMutationOptions<Awaited<ReturnType<typeof deleteOwner>>, TError,DeleteOwnerMutationVariables, TContext> => {

const mutationKey = getDeleteOwnerMutationKey();
const {mutation: mutationOptions, request: requestOptions} = options ?
      options.mutation && 'mutationKey' in options.mutation && options.mutation.mutationKey ?
      options
      : {...options, mutation: {...options.mutation, mutationKey}}
      : {mutation: { mutationKey, }, request: undefined};




      const mutationFn: MutationFunction<Awaited<ReturnType<typeof deleteOwner>>, DeleteOwnerMutationVariables> = (props) => {
          const {owner} = props ?? {};

          return  deleteOwner(owner,requestOptions)
        }






  return  { mutationFn, ...mutationOptions }}

    export type DeleteOwnerMutationResult = NonNullable<Awaited<ReturnType<typeof deleteOwner>>>

    export type DeleteOwnerMutationError = ErrorType<ErrorBody>
    export type DeleteOwnerMutationVariables = {owner: string}

    /**
 * Scope: admin, unrestricted.
 * @summary Delete an owner that has no repositories
 */
export const useDeleteOwner = <TError = ErrorType<ErrorBody>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof deleteOwner>>, TError,DeleteOwnerMutationVariables, TContext>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient): UseMutationResult<
        Awaited<ReturnType<typeof deleteOwner>>,
        TError,
        DeleteOwnerMutationVariables,
        TContext
      > => {
      return useMutation(getDeleteOwnerMutationOptions(options), queryClient);
    }

export const getGetOwnerUrl = (owner: string,) => {




  return `/api/owners/${encodeURIComponent(String(owner))}`
}

/**
 * Scope: any.
 * @summary Get an owner with its repositories
 */
export const getOwner = async (owner: string, options?: Parameters<typeof orvalFetch>[1]): Promise<OwnerGroup> => {

  return orvalFetch<OwnerGroup>(getGetOwnerUrl(owner),
  {
    ...options,
    method: 'GET'


  }
);}





export const getGetOwnerQueryKey = (owner: string,) => {
    return [
    `/api/owners/${owner}`
    ] as const;
    }


export const getGetOwnerQueryOptions = <TData = Awaited<ReturnType<typeof getOwner>>, TError = ErrorType<ErrorBody>>(owner: string, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof getOwner>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
) => {

const {query: queryOptions, request: requestOptions} = options ?? {};

  const queryKey =  queryOptions?.queryKey ?? getGetOwnerQueryKey(owner);



    const queryFn: QueryFunction<Awaited<ReturnType<typeof getOwner>>> = ({ signal }) => getOwner(owner, { signal, ...requestOptions });





   return  { queryKey, queryFn, enabled: owner !== null && owner !== undefined, ...queryOptions} as UseQueryOptions<Awaited<ReturnType<typeof getOwner>>, TError, TData> & { queryKey: DataTag<QueryKey, TData, TError> }
}

export type GetOwnerQueryResult = NonNullable<Awaited<ReturnType<typeof getOwner>>>
export type GetOwnerQueryError = ErrorType<ErrorBody>


/**
 * Scope: any.
 * @summary Get an owner with its repositories
 */
export function useGetOwner<TData = Awaited<ReturnType<typeof getOwner>>, TError = ErrorType<ErrorBody>>(
 owner: string, options: { query:Partial<UseQueryOptions<Awaited<ReturnType<typeof getOwner>>, TError, TData>> & Pick<
        DefinedInitialDataOptions<
          Awaited<ReturnType<typeof getOwner>>,
          TError,
          Awaited<ReturnType<typeof getOwner>>
        > , 'initialData'
      >, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  DefinedUseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: any.
 * @summary Get an owner with its repositories
 */
export function useGetOwner<TData = Awaited<ReturnType<typeof getOwner>>, TError = ErrorType<ErrorBody>>(
 owner: string, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof getOwner>>, TError, TData>> & Pick<
        UndefinedInitialDataOptions<
          Awaited<ReturnType<typeof getOwner>>,
          TError,
          Awaited<ReturnType<typeof getOwner>>
        > , 'initialData'
      >, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: any.
 * @summary Get an owner with its repositories
 */
export function useGetOwner<TData = Awaited<ReturnType<typeof getOwner>>, TError = ErrorType<ErrorBody>>(
 owner: string, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof getOwner>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: any.
 * @summary Get an owner with its repositories
 */
export function useGetOwner<TData = Awaited<ReturnType<typeof getOwner>>, TError = ErrorType<ErrorBody>>(
 owner: string, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof getOwner>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
 ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> } {

  const queryOptions = getGetOwnerQueryOptions(owner,options)

  const query = useQuery(queryOptions, queryClient) as  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> };

  return withQueryKey(query, queryOptions.queryKey);
}







export const getListPasskeysUrl = () => {




  return `/api/passkeys`
}

/**
 * Scope: admin, unrestricted.
 * @summary List the caller's passkeys
 */
export const listPasskeys = async ( options?: Parameters<typeof orvalFetch>[1]): Promise<Passkey[]> => {

  return orvalFetch<Passkey[]>(getListPasskeysUrl(),
  {
    ...options,
    method: 'GET'


  }
);}





export const getListPasskeysQueryKey = () => {
    return [
    `/api/passkeys`
    ] as const;
    }


export const getListPasskeysQueryOptions = <TData = Awaited<ReturnType<typeof listPasskeys>>, TError = ErrorType<ErrorBody>>( options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof listPasskeys>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
) => {

const {query: queryOptions, request: requestOptions} = options ?? {};

  const queryKey =  queryOptions?.queryKey ?? getListPasskeysQueryKey();



    const queryFn: QueryFunction<Awaited<ReturnType<typeof listPasskeys>>> = ({ signal }) => listPasskeys({ signal, ...requestOptions });





   return  { queryKey, queryFn, ...queryOptions} as UseQueryOptions<Awaited<ReturnType<typeof listPasskeys>>, TError, TData> & { queryKey: DataTag<QueryKey, TData, TError> }
}

export type ListPasskeysQueryResult = NonNullable<Awaited<ReturnType<typeof listPasskeys>>>
export type ListPasskeysQueryError = ErrorType<ErrorBody>


/**
 * Scope: admin, unrestricted.
 * @summary List the caller's passkeys
 */
export function useListPasskeys<TData = Awaited<ReturnType<typeof listPasskeys>>, TError = ErrorType<ErrorBody>>(
  options: { query:Partial<UseQueryOptions<Awaited<ReturnType<typeof listPasskeys>>, TError, TData>> & Pick<
        DefinedInitialDataOptions<
          Awaited<ReturnType<typeof listPasskeys>>,
          TError,
          Awaited<ReturnType<typeof listPasskeys>>
        > , 'initialData'
      >, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  DefinedUseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: admin, unrestricted.
 * @summary List the caller's passkeys
 */
export function useListPasskeys<TData = Awaited<ReturnType<typeof listPasskeys>>, TError = ErrorType<ErrorBody>>(
  options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof listPasskeys>>, TError, TData>> & Pick<
        UndefinedInitialDataOptions<
          Awaited<ReturnType<typeof listPasskeys>>,
          TError,
          Awaited<ReturnType<typeof listPasskeys>>
        > , 'initialData'
      >, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: admin, unrestricted.
 * @summary List the caller's passkeys
 */
export function useListPasskeys<TData = Awaited<ReturnType<typeof listPasskeys>>, TError = ErrorType<ErrorBody>>(
  options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof listPasskeys>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: admin, unrestricted.
 * @summary List the caller's passkeys
 */
export function useListPasskeys<TData = Awaited<ReturnType<typeof listPasskeys>>, TError = ErrorType<ErrorBody>>(
  options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof listPasskeys>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
 ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> } {

  const queryOptions = getListPasskeysQueryOptions(options)

  const query = useQuery(queryOptions, queryClient) as  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> };

  return withQueryKey(query, queryOptions.queryKey);
}







export const getAddPasskeyUrl = () => {




  return `/api/passkeys`
}

/**
 * Scope: admin, unrestricted. Every device of the caller is notified.
 * @summary Add the passkey the browser created
 */
export const addPasskey = async (addPasskeyRequest: AddPasskeyRequest, options?: Parameters<typeof orvalFetch>[1]): Promise<Passkey> => {

    const getHeaders = (h?: NonNullable<RequestInit['headers']>): Record<string, string | readonly string[]> => {
    if (!h) return {};
    if (h instanceof Headers) return Object.fromEntries(h.entries());
    if (Symbol.iterator in h) {
      return Object.fromEntries(
        Array.from(h as Iterable<Iterable<string>>, (entry) => Array.from(entry) as [string, string]),
      );
    }
    const headers: Record<string, string | readonly string[]> = {};
    for (const [name, value] of Object.entries<string | readonly string[] | undefined>(h)) {
      if (value !== undefined) headers[name] = value;
    }
    return headers;
  };
return orvalFetch<Passkey>(getAddPasskeyUrl(),
  {
    ...options,
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...getHeaders(options?.headers) },
    body: JSON.stringify(addPasskeyRequest)
  }
);}





export const getAddPasskeyMutationKey = () => ['addPasskey'] as const;

export const getAddPasskeyMutationOptions = <TError = ErrorType<ErrorBody>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof addPasskey>>, TError,AddPasskeyMutationVariables, TContext>, request?: SecondParameter<typeof orvalFetch>}
): UseMutationOptions<Awaited<ReturnType<typeof addPasskey>>, TError,AddPasskeyMutationVariables, TContext> => {

const mutationKey = getAddPasskeyMutationKey();
const {mutation: mutationOptions, request: requestOptions} = options ?
      options.mutation && 'mutationKey' in options.mutation && options.mutation.mutationKey ?
      options
      : {...options, mutation: {...options.mutation, mutationKey}}
      : {mutation: { mutationKey, }, request: undefined};




      const mutationFn: MutationFunction<Awaited<ReturnType<typeof addPasskey>>, AddPasskeyMutationVariables> = (props) => {
          const {data} = props ?? {};

          return  addPasskey(data,requestOptions)
        }






  return  { mutationFn, ...mutationOptions }}

    export type AddPasskeyMutationResult = NonNullable<Awaited<ReturnType<typeof addPasskey>>>
    export type AddPasskeyMutationBody = AddPasskeyRequest
    export type AddPasskeyMutationError = ErrorType<ErrorBody>
    export type AddPasskeyMutationVariables = {data: AddPasskeyRequest}

    /**
 * Scope: admin, unrestricted. Every device of the caller is notified.
 * @summary Add the passkey the browser created
 */
export const useAddPasskey = <TError = ErrorType<ErrorBody>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof addPasskey>>, TError,AddPasskeyMutationVariables, TContext>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient): UseMutationResult<
        Awaited<ReturnType<typeof addPasskey>>,
        TError,
        AddPasskeyMutationVariables,
        TContext
      > => {
      return useMutation(getAddPasskeyMutationOptions(options), queryClient);
    }

export const getChallengePasskeyUrl = () => {




  return `/api/passkeys/challenge`
}

/**
 * Scope: admin, unrestricted. Returns the options for navigator.credentials.get. The signature is good once, within 5 minutes, for adding a passkey, or for removing the one in remove.
 * @summary Ask for the signature that adding or removing a passkey needs
 */
export const challengePasskey = async (challengePasskeyRequest: ChallengePasskeyRequest, options?: Parameters<typeof orvalFetch>[1]): Promise<PasskeyOptions> => {

    const getHeaders = (h?: NonNullable<RequestInit['headers']>): Record<string, string | readonly string[]> => {
    if (!h) return {};
    if (h instanceof Headers) return Object.fromEntries(h.entries());
    if (Symbol.iterator in h) {
      return Object.fromEntries(
        Array.from(h as Iterable<Iterable<string>>, (entry) => Array.from(entry) as [string, string]),
      );
    }
    const headers: Record<string, string | readonly string[]> = {};
    for (const [name, value] of Object.entries<string | readonly string[] | undefined>(h)) {
      if (value !== undefined) headers[name] = value;
    }
    return headers;
  };
return orvalFetch<PasskeyOptions>(getChallengePasskeyUrl(),
  {
    ...options,
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...getHeaders(options?.headers) },
    body: JSON.stringify(challengePasskeyRequest)
  }
);}





export const getChallengePasskeyMutationKey = () => ['challengePasskey'] as const;

export const getChallengePasskeyMutationOptions = <TError = ErrorType<ErrorBody>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof challengePasskey>>, TError,ChallengePasskeyMutationVariables, TContext>, request?: SecondParameter<typeof orvalFetch>}
): UseMutationOptions<Awaited<ReturnType<typeof challengePasskey>>, TError,ChallengePasskeyMutationVariables, TContext> => {

const mutationKey = getChallengePasskeyMutationKey();
const {mutation: mutationOptions, request: requestOptions} = options ?
      options.mutation && 'mutationKey' in options.mutation && options.mutation.mutationKey ?
      options
      : {...options, mutation: {...options.mutation, mutationKey}}
      : {mutation: { mutationKey, }, request: undefined};




      const mutationFn: MutationFunction<Awaited<ReturnType<typeof challengePasskey>>, ChallengePasskeyMutationVariables> = (props) => {
          const {data} = props ?? {};

          return  challengePasskey(data,requestOptions)
        }






  return  { mutationFn, ...mutationOptions }}

    export type ChallengePasskeyMutationResult = NonNullable<Awaited<ReturnType<typeof challengePasskey>>>
    export type ChallengePasskeyMutationBody = ChallengePasskeyRequest
    export type ChallengePasskeyMutationError = ErrorType<ErrorBody>
    export type ChallengePasskeyMutationVariables = {data: ChallengePasskeyRequest}

    /**
 * Scope: admin, unrestricted. Returns the options for navigator.credentials.get. The signature is good once, within 5 minutes, for adding a passkey, or for removing the one in remove.
 * @summary Ask for the signature that adding or removing a passkey needs
 */
export const useChallengePasskey = <TError = ErrorType<ErrorBody>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof challengePasskey>>, TError,ChallengePasskeyMutationVariables, TContext>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient): UseMutationResult<
        Awaited<ReturnType<typeof challengePasskey>>,
        TError,
        ChallengePasskeyMutationVariables,
        TContext
      > => {
      return useMutation(getChallengePasskeyMutationOptions(options), queryClient);
    }

export const getBeginPasskeyUrl = () => {




  return `/api/passkeys/options`
}

/**
 * Scope: admin, unrestricted. Returns the options for navigator.credentials.create. Needs the signature of an existing passkey, except for the first one.
 * @summary Begin adding a passkey
 */
export const beginPasskey = async (beginPasskeyRequest: BeginPasskeyRequest, options?: Parameters<typeof orvalFetch>[1]): Promise<PasskeyOptions> => {

    const getHeaders = (h?: NonNullable<RequestInit['headers']>): Record<string, string | readonly string[]> => {
    if (!h) return {};
    if (h instanceof Headers) return Object.fromEntries(h.entries());
    if (Symbol.iterator in h) {
      return Object.fromEntries(
        Array.from(h as Iterable<Iterable<string>>, (entry) => Array.from(entry) as [string, string]),
      );
    }
    const headers: Record<string, string | readonly string[]> = {};
    for (const [name, value] of Object.entries<string | readonly string[] | undefined>(h)) {
      if (value !== undefined) headers[name] = value;
    }
    return headers;
  };
return orvalFetch<PasskeyOptions>(getBeginPasskeyUrl(),
  {
    ...options,
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...getHeaders(options?.headers) },
    body: JSON.stringify(beginPasskeyRequest)
  }
);}





export const getBeginPasskeyMutationKey = () => ['beginPasskey'] as const;

export const getBeginPasskeyMutationOptions = <TError = ErrorType<ErrorBody>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof beginPasskey>>, TError,BeginPasskeyMutationVariables, TContext>, request?: SecondParameter<typeof orvalFetch>}
): UseMutationOptions<Awaited<ReturnType<typeof beginPasskey>>, TError,BeginPasskeyMutationVariables, TContext> => {

const mutationKey = getBeginPasskeyMutationKey();
const {mutation: mutationOptions, request: requestOptions} = options ?
      options.mutation && 'mutationKey' in options.mutation && options.mutation.mutationKey ?
      options
      : {...options, mutation: {...options.mutation, mutationKey}}
      : {mutation: { mutationKey, }, request: undefined};




      const mutationFn: MutationFunction<Awaited<ReturnType<typeof beginPasskey>>, BeginPasskeyMutationVariables> = (props) => {
          const {data} = props ?? {};

          return  beginPasskey(data,requestOptions)
        }






  return  { mutationFn, ...mutationOptions }}

    export type BeginPasskeyMutationResult = NonNullable<Awaited<ReturnType<typeof beginPasskey>>>
    export type BeginPasskeyMutationBody = BeginPasskeyRequest
    export type BeginPasskeyMutationError = ErrorType<ErrorBody>
    export type BeginPasskeyMutationVariables = {data: BeginPasskeyRequest}

    /**
 * Scope: admin, unrestricted. Returns the options for navigator.credentials.create. Needs the signature of an existing passkey, except for the first one.
 * @summary Begin adding a passkey
 */
export const useBeginPasskey = <TError = ErrorType<ErrorBody>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof beginPasskey>>, TError,BeginPasskeyMutationVariables, TContext>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient): UseMutationResult<
        Awaited<ReturnType<typeof beginPasskey>>,
        TError,
        BeginPasskeyMutationVariables,
        TContext
      > => {
      return useMutation(getBeginPasskeyMutationOptions(options), queryClient);
    }

export const getRemovePasskeyUrl = (id: number,) => {




  return `/api/passkeys/${encodeURIComponent(String(id))}/remove`
}

/**
 * Scope: admin, unrestricted. Needs a passkey's signature.
 * @summary Remove a passkey
 */
export const removePasskey = async (id: number,
    signedRequest: SignedRequest, options?: Parameters<typeof orvalFetch>[1]): Promise<DeletedID> => {

    const getHeaders = (h?: NonNullable<RequestInit['headers']>): Record<string, string | readonly string[]> => {
    if (!h) return {};
    if (h instanceof Headers) return Object.fromEntries(h.entries());
    if (Symbol.iterator in h) {
      return Object.fromEntries(
        Array.from(h as Iterable<Iterable<string>>, (entry) => Array.from(entry) as [string, string]),
      );
    }
    const headers: Record<string, string | readonly string[]> = {};
    for (const [name, value] of Object.entries<string | readonly string[] | undefined>(h)) {
      if (value !== undefined) headers[name] = value;
    }
    return headers;
  };
return orvalFetch<DeletedID>(getRemovePasskeyUrl(id),
  {
    ...options,
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...getHeaders(options?.headers) },
    body: JSON.stringify(signedRequest)
  }
);}





export const getRemovePasskeyMutationKey = () => ['removePasskey'] as const;

export const getRemovePasskeyMutationOptions = <TError = ErrorType<ErrorBody>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof removePasskey>>, TError,RemovePasskeyMutationVariables, TContext>, request?: SecondParameter<typeof orvalFetch>}
): UseMutationOptions<Awaited<ReturnType<typeof removePasskey>>, TError,RemovePasskeyMutationVariables, TContext> => {

const mutationKey = getRemovePasskeyMutationKey();
const {mutation: mutationOptions, request: requestOptions} = options ?
      options.mutation && 'mutationKey' in options.mutation && options.mutation.mutationKey ?
      options
      : {...options, mutation: {...options.mutation, mutationKey}}
      : {mutation: { mutationKey, }, request: undefined};




      const mutationFn: MutationFunction<Awaited<ReturnType<typeof removePasskey>>, RemovePasskeyMutationVariables> = (props) => {
          const {id,data} = props ?? {};

          return  removePasskey(id,data,requestOptions)
        }






  return  { mutationFn, ...mutationOptions }}

    export type RemovePasskeyMutationResult = NonNullable<Awaited<ReturnType<typeof removePasskey>>>
    export type RemovePasskeyMutationBody = SignedRequest
    export type RemovePasskeyMutationError = ErrorType<ErrorBody>
    export type RemovePasskeyMutationVariables = {id: number;data: SignedRequest}

    /**
 * Scope: admin, unrestricted. Needs a passkey's signature.
 * @summary Remove a passkey
 */
export const useRemovePasskey = <TError = ErrorType<ErrorBody>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof removePasskey>>, TError,RemovePasskeyMutationVariables, TContext>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient): UseMutationResult<
        Awaited<ReturnType<typeof removePasskey>>,
        TError,
        RemovePasskeyMutationVariables,
        TContext
      > => {
      return useMutation(getRemovePasskeyMutationOptions(options), queryClient);
    }

export const getListPushDevicesUrl = () => {




  return `/api/push/devices`
}

/**
 * Scope: admin, unrestricted.
 * @summary List the devices the caller gets notifications on
 */
export const listPushDevices = async ( options?: Parameters<typeof orvalFetch>[1]): Promise<PushDevice[]> => {

  return orvalFetch<PushDevice[]>(getListPushDevicesUrl(),
  {
    ...options,
    method: 'GET'


  }
);}





export const getListPushDevicesQueryKey = () => {
    return [
    `/api/push/devices`
    ] as const;
    }


export const getListPushDevicesQueryOptions = <TData = Awaited<ReturnType<typeof listPushDevices>>, TError = ErrorType<ErrorBody>>( options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof listPushDevices>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
) => {

const {query: queryOptions, request: requestOptions} = options ?? {};

  const queryKey =  queryOptions?.queryKey ?? getListPushDevicesQueryKey();



    const queryFn: QueryFunction<Awaited<ReturnType<typeof listPushDevices>>> = ({ signal }) => listPushDevices({ signal, ...requestOptions });





   return  { queryKey, queryFn, ...queryOptions} as UseQueryOptions<Awaited<ReturnType<typeof listPushDevices>>, TError, TData> & { queryKey: DataTag<QueryKey, TData, TError> }
}

export type ListPushDevicesQueryResult = NonNullable<Awaited<ReturnType<typeof listPushDevices>>>
export type ListPushDevicesQueryError = ErrorType<ErrorBody>


/**
 * Scope: admin, unrestricted.
 * @summary List the devices the caller gets notifications on
 */
export function useListPushDevices<TData = Awaited<ReturnType<typeof listPushDevices>>, TError = ErrorType<ErrorBody>>(
  options: { query:Partial<UseQueryOptions<Awaited<ReturnType<typeof listPushDevices>>, TError, TData>> & Pick<
        DefinedInitialDataOptions<
          Awaited<ReturnType<typeof listPushDevices>>,
          TError,
          Awaited<ReturnType<typeof listPushDevices>>
        > , 'initialData'
      >, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  DefinedUseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: admin, unrestricted.
 * @summary List the devices the caller gets notifications on
 */
export function useListPushDevices<TData = Awaited<ReturnType<typeof listPushDevices>>, TError = ErrorType<ErrorBody>>(
  options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof listPushDevices>>, TError, TData>> & Pick<
        UndefinedInitialDataOptions<
          Awaited<ReturnType<typeof listPushDevices>>,
          TError,
          Awaited<ReturnType<typeof listPushDevices>>
        > , 'initialData'
      >, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: admin, unrestricted.
 * @summary List the devices the caller gets notifications on
 */
export function useListPushDevices<TData = Awaited<ReturnType<typeof listPushDevices>>, TError = ErrorType<ErrorBody>>(
  options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof listPushDevices>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: admin, unrestricted.
 * @summary List the devices the caller gets notifications on
 */
export function useListPushDevices<TData = Awaited<ReturnType<typeof listPushDevices>>, TError = ErrorType<ErrorBody>>(
  options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof listPushDevices>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
 ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> } {

  const queryOptions = getListPushDevicesQueryOptions(options)

  const query = useQuery(queryOptions, queryClient) as  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> };

  return withQueryKey(query, queryOptions.queryKey);
}







export const getSavePushDeviceUrl = () => {




  return `/api/push/devices`
}

/**
 * Scope: admin, unrestricted. The endpoint must be on a push service in --push-services.
 * @summary Add a device, or change the one with this endpoint
 */
export const savePushDevice = async (savePushDeviceRequest: SavePushDeviceRequest, options?: Parameters<typeof orvalFetch>[1]): Promise<PushDevice> => {

    const getHeaders = (h?: NonNullable<RequestInit['headers']>): Record<string, string | readonly string[]> => {
    if (!h) return {};
    if (h instanceof Headers) return Object.fromEntries(h.entries());
    if (Symbol.iterator in h) {
      return Object.fromEntries(
        Array.from(h as Iterable<Iterable<string>>, (entry) => Array.from(entry) as [string, string]),
      );
    }
    const headers: Record<string, string | readonly string[]> = {};
    for (const [name, value] of Object.entries<string | readonly string[] | undefined>(h)) {
      if (value !== undefined) headers[name] = value;
    }
    return headers;
  };
return orvalFetch<PushDevice>(getSavePushDeviceUrl(),
  {
    ...options,
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', ...getHeaders(options?.headers) },
    body: JSON.stringify(savePushDeviceRequest)
  }
);}





export const getSavePushDeviceMutationKey = () => ['savePushDevice'] as const;

export const getSavePushDeviceMutationOptions = <TError = ErrorType<ErrorBody>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof savePushDevice>>, TError,SavePushDeviceMutationVariables, TContext>, request?: SecondParameter<typeof orvalFetch>}
): UseMutationOptions<Awaited<ReturnType<typeof savePushDevice>>, TError,SavePushDeviceMutationVariables, TContext> => {

const mutationKey = getSavePushDeviceMutationKey();
const {mutation: mutationOptions, request: requestOptions} = options ?
      options.mutation && 'mutationKey' in options.mutation && options.mutation.mutationKey ?
      options
      : {...options, mutation: {...options.mutation, mutationKey}}
      : {mutation: { mutationKey, }, request: undefined};




      const mutationFn: MutationFunction<Awaited<ReturnType<typeof savePushDevice>>, SavePushDeviceMutationVariables> = (props) => {
          const {data} = props ?? {};

          return  savePushDevice(data,requestOptions)
        }






  return  { mutationFn, ...mutationOptions }}

    export type SavePushDeviceMutationResult = NonNullable<Awaited<ReturnType<typeof savePushDevice>>>
    export type SavePushDeviceMutationBody = SavePushDeviceRequest
    export type SavePushDeviceMutationError = ErrorType<ErrorBody>
    export type SavePushDeviceMutationVariables = {data: SavePushDeviceRequest}

    /**
 * Scope: admin, unrestricted. The endpoint must be on a push service in --push-services.
 * @summary Add a device, or change the one with this endpoint
 */
export const useSavePushDevice = <TError = ErrorType<ErrorBody>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof savePushDevice>>, TError,SavePushDeviceMutationVariables, TContext>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient): UseMutationResult<
        Awaited<ReturnType<typeof savePushDevice>>,
        TError,
        SavePushDeviceMutationVariables,
        TContext
      > => {
      return useMutation(getSavePushDeviceMutationOptions(options), queryClient);
    }

export const getDeletePushDeviceUrl = (id: number,) => {




  return `/api/push/devices/${encodeURIComponent(String(id))}`
}

/**
 * Scope: admin, unrestricted.
 * @summary Stop notifications on a device
 */
export const deletePushDevice = async (id: number, options?: Parameters<typeof orvalFetch>[1]): Promise<DeletedID> => {

  return orvalFetch<DeletedID>(getDeletePushDeviceUrl(id),
  {
    ...options,
    method: 'DELETE'


  }
);}





export const getDeletePushDeviceMutationKey = () => ['deletePushDevice'] as const;

export const getDeletePushDeviceMutationOptions = <TError = ErrorType<ErrorBody>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof deletePushDevice>>, TError,DeletePushDeviceMutationVariables, TContext>, request?: SecondParameter<typeof orvalFetch>}
): UseMutationOptions<Awaited<ReturnType<typeof deletePushDevice>>, TError,DeletePushDeviceMutationVariables, TContext> => {

const mutationKey = getDeletePushDeviceMutationKey();
const {mutation: mutationOptions, request: requestOptions} = options ?
      options.mutation && 'mutationKey' in options.mutation && options.mutation.mutationKey ?
      options
      : {...options, mutation: {...options.mutation, mutationKey}}
      : {mutation: { mutationKey, }, request: undefined};




      const mutationFn: MutationFunction<Awaited<ReturnType<typeof deletePushDevice>>, DeletePushDeviceMutationVariables> = (props) => {
          const {id} = props ?? {};

          return  deletePushDevice(id,requestOptions)
        }






  return  { mutationFn, ...mutationOptions }}

    export type DeletePushDeviceMutationResult = NonNullable<Awaited<ReturnType<typeof deletePushDevice>>>

    export type DeletePushDeviceMutationError = ErrorType<ErrorBody>
    export type DeletePushDeviceMutationVariables = {id: number}

    /**
 * Scope: admin, unrestricted.
 * @summary Stop notifications on a device
 */
export const useDeletePushDevice = <TError = ErrorType<ErrorBody>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof deletePushDevice>>, TError,DeletePushDeviceMutationVariables, TContext>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient): UseMutationResult<
        Awaited<ReturnType<typeof deletePushDevice>>,
        TError,
        DeletePushDeviceMutationVariables,
        TContext
      > => {
      return useMutation(getDeletePushDeviceMutationOptions(options), queryClient);
    }

export const getTestPushDeviceUrl = (id: number,) => {




  return `/api/push/devices/${encodeURIComponent(String(id))}/test`
}

/**
 * Scope: admin, unrestricted. Returns 502 with the reason when the push service refuses it.
 * @summary Send a test notification to a device
 */
export const testPushDevice = async (id: number, options?: Parameters<typeof orvalFetch>[1]): Promise<PushDevice> => {

  return orvalFetch<PushDevice>(getTestPushDeviceUrl(id),
  {
    ...options,
    method: 'POST'


  }
);}





export const getTestPushDeviceMutationKey = () => ['testPushDevice'] as const;

export const getTestPushDeviceMutationOptions = <TError = ErrorType<ErrorBody>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof testPushDevice>>, TError,TestPushDeviceMutationVariables, TContext>, request?: SecondParameter<typeof orvalFetch>}
): UseMutationOptions<Awaited<ReturnType<typeof testPushDevice>>, TError,TestPushDeviceMutationVariables, TContext> => {

const mutationKey = getTestPushDeviceMutationKey();
const {mutation: mutationOptions, request: requestOptions} = options ?
      options.mutation && 'mutationKey' in options.mutation && options.mutation.mutationKey ?
      options
      : {...options, mutation: {...options.mutation, mutationKey}}
      : {mutation: { mutationKey, }, request: undefined};




      const mutationFn: MutationFunction<Awaited<ReturnType<typeof testPushDevice>>, TestPushDeviceMutationVariables> = (props) => {
          const {id} = props ?? {};

          return  testPushDevice(id,requestOptions)
        }






  return  { mutationFn, ...mutationOptions }}

    export type TestPushDeviceMutationResult = NonNullable<Awaited<ReturnType<typeof testPushDevice>>>

    export type TestPushDeviceMutationError = ErrorType<ErrorBody>
    export type TestPushDeviceMutationVariables = {id: number}

    /**
 * Scope: admin, unrestricted. Returns 502 with the reason when the push service refuses it.
 * @summary Send a test notification to a device
 */
export const useTestPushDevice = <TError = ErrorType<ErrorBody>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof testPushDevice>>, TError,TestPushDeviceMutationVariables, TContext>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient): UseMutationResult<
        Awaited<ReturnType<typeof testPushDevice>>,
        TError,
        TestPushDeviceMutationVariables,
        TContext
      > => {
      return useMutation(getTestPushDeviceMutationOptions(options), queryClient);
    }

export const getGetPushKeyUrl = () => {




  return `/api/push/key`
}

/**
 * Scope: admin, unrestricted.
 * @summary The key browsers subscribe to notifications with
 */
export const getPushKey = async ( options?: Parameters<typeof orvalFetch>[1]): Promise<PushKey> => {

  return orvalFetch<PushKey>(getGetPushKeyUrl(),
  {
    ...options,
    method: 'GET'


  }
);}





export const getGetPushKeyQueryKey = () => {
    return [
    `/api/push/key`
    ] as const;
    }


export const getGetPushKeyQueryOptions = <TData = Awaited<ReturnType<typeof getPushKey>>, TError = ErrorType<ErrorBody>>( options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof getPushKey>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
) => {

const {query: queryOptions, request: requestOptions} = options ?? {};

  const queryKey =  queryOptions?.queryKey ?? getGetPushKeyQueryKey();



    const queryFn: QueryFunction<Awaited<ReturnType<typeof getPushKey>>> = ({ signal }) => getPushKey({ signal, ...requestOptions });





   return  { queryKey, queryFn, ...queryOptions} as UseQueryOptions<Awaited<ReturnType<typeof getPushKey>>, TError, TData> & { queryKey: DataTag<QueryKey, TData, TError> }
}

export type GetPushKeyQueryResult = NonNullable<Awaited<ReturnType<typeof getPushKey>>>
export type GetPushKeyQueryError = ErrorType<ErrorBody>


/**
 * Scope: admin, unrestricted.
 * @summary The key browsers subscribe to notifications with
 */
export function useGetPushKey<TData = Awaited<ReturnType<typeof getPushKey>>, TError = ErrorType<ErrorBody>>(
  options: { query:Partial<UseQueryOptions<Awaited<ReturnType<typeof getPushKey>>, TError, TData>> & Pick<
        DefinedInitialDataOptions<
          Awaited<ReturnType<typeof getPushKey>>,
          TError,
          Awaited<ReturnType<typeof getPushKey>>
        > , 'initialData'
      >, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  DefinedUseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: admin, unrestricted.
 * @summary The key browsers subscribe to notifications with
 */
export function useGetPushKey<TData = Awaited<ReturnType<typeof getPushKey>>, TError = ErrorType<ErrorBody>>(
  options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof getPushKey>>, TError, TData>> & Pick<
        UndefinedInitialDataOptions<
          Awaited<ReturnType<typeof getPushKey>>,
          TError,
          Awaited<ReturnType<typeof getPushKey>>
        > , 'initialData'
      >, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: admin, unrestricted.
 * @summary The key browsers subscribe to notifications with
 */
export function useGetPushKey<TData = Awaited<ReturnType<typeof getPushKey>>, TError = ErrorType<ErrorBody>>(
  options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof getPushKey>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: admin, unrestricted.
 * @summary The key browsers subscribe to notifications with
 */
export function useGetPushKey<TData = Awaited<ReturnType<typeof getPushKey>>, TError = ErrorType<ErrorBody>>(
  options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof getPushKey>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
 ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> } {

  const queryOptions = getGetPushKeyQueryOptions(options)

  const query = useQuery(queryOptions, queryClient) as  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> };

  return withQueryKey(query, queryOptions.queryKey);
}







export const getListReposUrl = () => {




  return `/api/repos`
}

/**
 * Scope: read. Branches are left out; get a repository to read them.
 * @summary List the repositories the caller can read
 */
export const listRepos = async ( options?: Parameters<typeof orvalFetch>[1]): Promise<RepoSummary[]> => {

  return orvalFetch<RepoSummary[]>(getListReposUrl(),
  {
    ...options,
    method: 'GET'


  }
);}





export const getListReposQueryKey = () => {
    return [
    `/api/repos`
    ] as const;
    }


export const getListReposQueryOptions = <TData = Awaited<ReturnType<typeof listRepos>>, TError = ErrorType<ErrorBody>>( options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof listRepos>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
) => {

const {query: queryOptions, request: requestOptions} = options ?? {};

  const queryKey =  queryOptions?.queryKey ?? getListReposQueryKey();



    const queryFn: QueryFunction<Awaited<ReturnType<typeof listRepos>>> = ({ signal }) => listRepos({ signal, ...requestOptions });





   return  { queryKey, queryFn, ...queryOptions} as UseQueryOptions<Awaited<ReturnType<typeof listRepos>>, TError, TData> & { queryKey: DataTag<QueryKey, TData, TError> }
}

export type ListReposQueryResult = NonNullable<Awaited<ReturnType<typeof listRepos>>>
export type ListReposQueryError = ErrorType<ErrorBody>


/**
 * Scope: read. Branches are left out; get a repository to read them.
 * @summary List the repositories the caller can read
 */
export function useListRepos<TData = Awaited<ReturnType<typeof listRepos>>, TError = ErrorType<ErrorBody>>(
  options: { query:Partial<UseQueryOptions<Awaited<ReturnType<typeof listRepos>>, TError, TData>> & Pick<
        DefinedInitialDataOptions<
          Awaited<ReturnType<typeof listRepos>>,
          TError,
          Awaited<ReturnType<typeof listRepos>>
        > , 'initialData'
      >, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  DefinedUseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: read. Branches are left out; get a repository to read them.
 * @summary List the repositories the caller can read
 */
export function useListRepos<TData = Awaited<ReturnType<typeof listRepos>>, TError = ErrorType<ErrorBody>>(
  options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof listRepos>>, TError, TData>> & Pick<
        UndefinedInitialDataOptions<
          Awaited<ReturnType<typeof listRepos>>,
          TError,
          Awaited<ReturnType<typeof listRepos>>
        > , 'initialData'
      >, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: read. Branches are left out; get a repository to read them.
 * @summary List the repositories the caller can read
 */
export function useListRepos<TData = Awaited<ReturnType<typeof listRepos>>, TError = ErrorType<ErrorBody>>(
  options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof listRepos>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: read. Branches are left out; get a repository to read them.
 * @summary List the repositories the caller can read
 */
export function useListRepos<TData = Awaited<ReturnType<typeof listRepos>>, TError = ErrorType<ErrorBody>>(
  options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof listRepos>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
 ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> } {

  const queryOptions = getListReposQueryOptions(options)

  const query = useQuery(queryOptions, queryClient) as  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> };

  return withQueryKey(query, queryOptions.queryKey);
}







export const getCreateRepoUrl = () => {




  return `/api/repos`
}

/**
 * Scope: admin. The owner must exist.
 * @summary Create a repository
 */
export const createRepo = async (createRepoRequest: CreateRepoRequest, options?: Parameters<typeof orvalFetch>[1]): Promise<RepoView> => {

    const getHeaders = (h?: NonNullable<RequestInit['headers']>): Record<string, string | readonly string[]> => {
    if (!h) return {};
    if (h instanceof Headers) return Object.fromEntries(h.entries());
    if (Symbol.iterator in h) {
      return Object.fromEntries(
        Array.from(h as Iterable<Iterable<string>>, (entry) => Array.from(entry) as [string, string]),
      );
    }
    const headers: Record<string, string | readonly string[]> = {};
    for (const [name, value] of Object.entries<string | readonly string[] | undefined>(h)) {
      if (value !== undefined) headers[name] = value;
    }
    return headers;
  };
return orvalFetch<RepoView>(getCreateRepoUrl(),
  {
    ...options,
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...getHeaders(options?.headers) },
    body: JSON.stringify(createRepoRequest)
  }
);}





export const getCreateRepoMutationKey = () => ['createRepo'] as const;

export const getCreateRepoMutationOptions = <TError = ErrorType<ErrorBody>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof createRepo>>, TError,CreateRepoMutationVariables, TContext>, request?: SecondParameter<typeof orvalFetch>}
): UseMutationOptions<Awaited<ReturnType<typeof createRepo>>, TError,CreateRepoMutationVariables, TContext> => {

const mutationKey = getCreateRepoMutationKey();
const {mutation: mutationOptions, request: requestOptions} = options ?
      options.mutation && 'mutationKey' in options.mutation && options.mutation.mutationKey ?
      options
      : {...options, mutation: {...options.mutation, mutationKey}}
      : {mutation: { mutationKey, }, request: undefined};




      const mutationFn: MutationFunction<Awaited<ReturnType<typeof createRepo>>, CreateRepoMutationVariables> = (props) => {
          const {data} = props ?? {};

          return  createRepo(data,requestOptions)
        }






  return  { mutationFn, ...mutationOptions }}

    export type CreateRepoMutationResult = NonNullable<Awaited<ReturnType<typeof createRepo>>>
    export type CreateRepoMutationBody = CreateRepoRequest
    export type CreateRepoMutationError = ErrorType<ErrorBody>
    export type CreateRepoMutationVariables = {data: CreateRepoRequest}

    /**
 * Scope: admin. The owner must exist.
 * @summary Create a repository
 */
export const useCreateRepo = <TError = ErrorType<ErrorBody>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof createRepo>>, TError,CreateRepoMutationVariables, TContext>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient): UseMutationResult<
        Awaited<ReturnType<typeof createRepo>>,
        TError,
        CreateRepoMutationVariables,
        TContext
      > => {
      return useMutation(getCreateRepoMutationOptions(options), queryClient);
    }

export const getDeleteRepoUrl = (owner: string,
    repo: string,) => {




  return `/api/repos/${encodeURIComponent(String(owner))}/${encodeURIComponent(String(repo))}`
}

/**
 * Scope: admin.
 * @summary Delete a repository with its releases and images
 */
export const deleteRepo = async (owner: string,
    repo: string, options?: Parameters<typeof orvalFetch>[1]): Promise<DeletedName> => {

  return orvalFetch<DeletedName>(getDeleteRepoUrl(owner,repo),
  {
    ...options,
    method: 'DELETE'


  }
);}





export const getDeleteRepoMutationKey = () => ['deleteRepo'] as const;

export const getDeleteRepoMutationOptions = <TError = ErrorType<ErrorBody>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof deleteRepo>>, TError,DeleteRepoMutationVariables, TContext>, request?: SecondParameter<typeof orvalFetch>}
): UseMutationOptions<Awaited<ReturnType<typeof deleteRepo>>, TError,DeleteRepoMutationVariables, TContext> => {

const mutationKey = getDeleteRepoMutationKey();
const {mutation: mutationOptions, request: requestOptions} = options ?
      options.mutation && 'mutationKey' in options.mutation && options.mutation.mutationKey ?
      options
      : {...options, mutation: {...options.mutation, mutationKey}}
      : {mutation: { mutationKey, }, request: undefined};




      const mutationFn: MutationFunction<Awaited<ReturnType<typeof deleteRepo>>, DeleteRepoMutationVariables> = (props) => {
          const {owner,repo} = props ?? {};

          return  deleteRepo(owner,repo,requestOptions)
        }






  return  { mutationFn, ...mutationOptions }}

    export type DeleteRepoMutationResult = NonNullable<Awaited<ReturnType<typeof deleteRepo>>>

    export type DeleteRepoMutationError = ErrorType<ErrorBody>
    export type DeleteRepoMutationVariables = {owner: string;repo: string}

    /**
 * Scope: admin.
 * @summary Delete a repository with its releases and images
 */
export const useDeleteRepo = <TError = ErrorType<ErrorBody>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof deleteRepo>>, TError,DeleteRepoMutationVariables, TContext>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient): UseMutationResult<
        Awaited<ReturnType<typeof deleteRepo>>,
        TError,
        DeleteRepoMutationVariables,
        TContext
      > => {
      return useMutation(getDeleteRepoMutationOptions(options), queryClient);
    }

export const getGetRepoUrl = (owner: string,
    repo: string,) => {




  return `/api/repos/${encodeURIComponent(String(owner))}/${encodeURIComponent(String(repo))}`
}

/**
 * Scope: read.
 * @summary Get a repository
 */
export const getRepo = async (owner: string,
    repo: string, options?: Parameters<typeof orvalFetch>[1]): Promise<RepoView> => {

  return orvalFetch<RepoView>(getGetRepoUrl(owner,repo),
  {
    ...options,
    method: 'GET'


  }
);}





export const getGetRepoQueryKey = (owner: string,
    repo: string,) => {
    return [
    `/api/repos/${owner}/${repo}`
    ] as const;
    }


export const getGetRepoQueryOptions = <TData = Awaited<ReturnType<typeof getRepo>>, TError = ErrorType<ErrorBody>>(owner: string,
    repo: string, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof getRepo>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
) => {

const {query: queryOptions, request: requestOptions} = options ?? {};

  const queryKey =  queryOptions?.queryKey ?? getGetRepoQueryKey(owner,repo);



    const queryFn: QueryFunction<Awaited<ReturnType<typeof getRepo>>> = ({ signal }) => getRepo(owner,repo, { signal, ...requestOptions });





   return  { queryKey, queryFn, enabled: owner !== null && owner !== undefined && repo !== null && repo !== undefined, ...queryOptions} as UseQueryOptions<Awaited<ReturnType<typeof getRepo>>, TError, TData> & { queryKey: DataTag<QueryKey, TData, TError> }
}

export type GetRepoQueryResult = NonNullable<Awaited<ReturnType<typeof getRepo>>>
export type GetRepoQueryError = ErrorType<ErrorBody>


/**
 * Scope: read.
 * @summary Get a repository
 */
export function useGetRepo<TData = Awaited<ReturnType<typeof getRepo>>, TError = ErrorType<ErrorBody>>(
 owner: string,
    repo: string, options: { query:Partial<UseQueryOptions<Awaited<ReturnType<typeof getRepo>>, TError, TData>> & Pick<
        DefinedInitialDataOptions<
          Awaited<ReturnType<typeof getRepo>>,
          TError,
          Awaited<ReturnType<typeof getRepo>>
        > , 'initialData'
      >, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  DefinedUseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: read.
 * @summary Get a repository
 */
export function useGetRepo<TData = Awaited<ReturnType<typeof getRepo>>, TError = ErrorType<ErrorBody>>(
 owner: string,
    repo: string, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof getRepo>>, TError, TData>> & Pick<
        UndefinedInitialDataOptions<
          Awaited<ReturnType<typeof getRepo>>,
          TError,
          Awaited<ReturnType<typeof getRepo>>
        > , 'initialData'
      >, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: read.
 * @summary Get a repository
 */
export function useGetRepo<TData = Awaited<ReturnType<typeof getRepo>>, TError = ErrorType<ErrorBody>>(
 owner: string,
    repo: string, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof getRepo>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: read.
 * @summary Get a repository
 */
export function useGetRepo<TData = Awaited<ReturnType<typeof getRepo>>, TError = ErrorType<ErrorBody>>(
 owner: string,
    repo: string, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof getRepo>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
 ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> } {

  const queryOptions = getGetRepoQueryOptions(owner,repo,options)

  const query = useQuery(queryOptions, queryClient) as  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> };

  return withQueryKey(query, queryOptions.queryKey);
}







export const getEditRepoUrl = (owner: string,
    repo: string,) => {




  return `/api/repos/${encodeURIComponent(String(owner))}/${encodeURIComponent(String(repo))}`
}

/**
 * Scope: admin.
 * @summary Change a repository's settings
 */
export const editRepo = async (owner: string,
    repo: string,
    editRepoRequest: EditRepoRequest, options?: Parameters<typeof orvalFetch>[1]): Promise<RepoView> => {

    const getHeaders = (h?: NonNullable<RequestInit['headers']>): Record<string, string | readonly string[]> => {
    if (!h) return {};
    if (h instanceof Headers) return Object.fromEntries(h.entries());
    if (Symbol.iterator in h) {
      return Object.fromEntries(
        Array.from(h as Iterable<Iterable<string>>, (entry) => Array.from(entry) as [string, string]),
      );
    }
    const headers: Record<string, string | readonly string[]> = {};
    for (const [name, value] of Object.entries<string | readonly string[] | undefined>(h)) {
      if (value !== undefined) headers[name] = value;
    }
    return headers;
  };
return orvalFetch<RepoView>(getEditRepoUrl(owner,repo),
  {
    ...options,
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', ...getHeaders(options?.headers) },
    body: JSON.stringify(editRepoRequest)
  }
);}





export const getEditRepoMutationKey = () => ['editRepo'] as const;

export const getEditRepoMutationOptions = <TError = ErrorType<ErrorBody>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof editRepo>>, TError,EditRepoMutationVariables, TContext>, request?: SecondParameter<typeof orvalFetch>}
): UseMutationOptions<Awaited<ReturnType<typeof editRepo>>, TError,EditRepoMutationVariables, TContext> => {

const mutationKey = getEditRepoMutationKey();
const {mutation: mutationOptions, request: requestOptions} = options ?
      options.mutation && 'mutationKey' in options.mutation && options.mutation.mutationKey ?
      options
      : {...options, mutation: {...options.mutation, mutationKey}}
      : {mutation: { mutationKey, }, request: undefined};




      const mutationFn: MutationFunction<Awaited<ReturnType<typeof editRepo>>, EditRepoMutationVariables> = (props) => {
          const {owner,repo,data} = props ?? {};

          return  editRepo(owner,repo,data,requestOptions)
        }






  return  { mutationFn, ...mutationOptions }}

    export type EditRepoMutationResult = NonNullable<Awaited<ReturnType<typeof editRepo>>>
    export type EditRepoMutationBody = EditRepoRequest
    export type EditRepoMutationError = ErrorType<ErrorBody>
    export type EditRepoMutationVariables = {owner: string;repo: string;data: EditRepoRequest}

    /**
 * Scope: admin.
 * @summary Change a repository's settings
 */
export const useEditRepo = <TError = ErrorType<ErrorBody>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof editRepo>>, TError,EditRepoMutationVariables, TContext>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient): UseMutationResult<
        Awaited<ReturnType<typeof editRepo>>,
        TError,
        EditRepoMutationVariables,
        TContext
      > => {
      return useMutation(getEditRepoMutationOptions(options), queryClient);
    }

export const getUploadAttachmentUrl = (owner: string,
    repo: string,
    params: UploadAttachmentParams,) => {
  const normalizedParams = new URLSearchParams();

  Object.entries(params || {}).forEach(([key, value]) => {

    if (value !== undefined) {
      normalizedParams.append(key, value === null ? 'null' : String(value))
    }
  });

  const stringifiedParams = normalizedParams.toString();

  return stringifiedParams.length > 0 ? `/api/repos/${encodeURIComponent(String(owner))}/${encodeURIComponent(String(repo))}/attachments?${stringifiedParams}` : `/api/repos/${encodeURIComponent(String(owner))}/${encodeURIComponent(String(repo))}/attachments`
}

/**
 * Scope: write. The request body is the file: a PNG, JPEG, GIF, WebP or AVIF image, or an MP4, WebM or QuickTime video, with that Content-Type. Link the returned url from Markdown as ![alt](url); a video renders as a player.
 * @summary Upload an image or video
 */
export const uploadAttachment = async (owner: string,
    repo: string,
    uploadAttachmentBody: Blob,
    params: UploadAttachmentParams, options?: Parameters<typeof orvalFetch>[1]): Promise<Attachment> => {

    const getHeaders = (h?: NonNullable<RequestInit['headers']>): Record<string, string | readonly string[]> => {
    if (!h) return {};
    if (h instanceof Headers) return Object.fromEntries(h.entries());
    if (Symbol.iterator in h) {
      return Object.fromEntries(
        Array.from(h as Iterable<Iterable<string>>, (entry) => Array.from(entry) as [string, string]),
      );
    }
    const headers: Record<string, string | readonly string[]> = {};
    for (const [name, value] of Object.entries<string | readonly string[] | undefined>(h)) {
      if (value !== undefined) headers[name] = value;
    }
    return headers;
  };
return orvalFetch<Attachment>(getUploadAttachmentUrl(owner,repo,params),
  {
    ...options,
    method: 'POST',
    headers: { 'Content-Type': 'application/octet-stream', ...getHeaders(options?.headers) },
    body: uploadAttachmentBody
  }
);}





export const getUploadAttachmentMutationKey = () => ['uploadAttachment'] as const;

export const getUploadAttachmentMutationOptions = <TError = ErrorType<ErrorBody>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof uploadAttachment>>, TError,UploadAttachmentMutationVariables, TContext>, request?: SecondParameter<typeof orvalFetch>}
): UseMutationOptions<Awaited<ReturnType<typeof uploadAttachment>>, TError,UploadAttachmentMutationVariables, TContext> => {

const mutationKey = getUploadAttachmentMutationKey();
const {mutation: mutationOptions, request: requestOptions} = options ?
      options.mutation && 'mutationKey' in options.mutation && options.mutation.mutationKey ?
      options
      : {...options, mutation: {...options.mutation, mutationKey}}
      : {mutation: { mutationKey, }, request: undefined};




      const mutationFn: MutationFunction<Awaited<ReturnType<typeof uploadAttachment>>, UploadAttachmentMutationVariables> = (props) => {
          const {owner,repo,data,params} = props ?? {};

          return  uploadAttachment(owner,repo,data,params,requestOptions)
        }






  return  { mutationFn, ...mutationOptions }}

    export type UploadAttachmentMutationResult = NonNullable<Awaited<ReturnType<typeof uploadAttachment>>>
    export type UploadAttachmentMutationBody = Blob
    export type UploadAttachmentMutationError = ErrorType<ErrorBody>
    export type UploadAttachmentMutationVariables = {owner: string;repo: string;data: Blob;params: UploadAttachmentParams}

    /**
 * Scope: write. The request body is the file: a PNG, JPEG, GIF, WebP or AVIF image, or an MP4, WebM or QuickTime video, with that Content-Type. Link the returned url from Markdown as ![alt](url); a video renders as a player.
 * @summary Upload an image or video
 */
export const useUploadAttachment = <TError = ErrorType<ErrorBody>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof uploadAttachment>>, TError,UploadAttachmentMutationVariables, TContext>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient): UseMutationResult<
        Awaited<ReturnType<typeof uploadAttachment>>,
        TError,
        UploadAttachmentMutationVariables,
        TContext
      > => {
      return useMutation(getUploadAttachmentMutationOptions(options), queryClient);
    }

export const getGetRepositoryBlameUrl = (owner: string,
    repo: string,
    params?: GetRepositoryBlameParams,) => {
  const normalizedParams = new URLSearchParams();

  Object.entries(params || {}).forEach(([key, value]) => {

    if (value !== undefined) {
      normalizedParams.append(key, value === null ? 'null' : String(value))
    }
  });

  const stringifiedParams = normalizedParams.toString();

  return stringifiedParams.length > 0 ? `/api/repos/${encodeURIComponent(String(owner))}/${encodeURIComponent(String(repo))}/blame?${stringifiedParams}` : `/api/repos/${encodeURIComponent(String(owner))}/${encodeURIComponent(String(repo))}/blame`
}

/**
 * Scope: read.
 * @summary Read the commit that last changed each line of a file
 */
export const getRepositoryBlame = async (owner: string,
    repo: string,
    params?: GetRepositoryBlameParams, options?: Parameters<typeof orvalFetch>[1]): Promise<BlameResponse> => {

  return orvalFetch<BlameResponse>(getGetRepositoryBlameUrl(owner,repo,params),
  {
    ...options,
    method: 'GET'


  }
);}





export const getGetRepositoryBlameQueryKey = (owner: string,
    repo: string,
    params?: GetRepositoryBlameParams,) => {
    return [
    `/api/repos/${owner}/${repo}/blame`, ...(params ? [params] : [])
    ] as const;
    }


export const getGetRepositoryBlameQueryOptions = <TData = Awaited<ReturnType<typeof getRepositoryBlame>>, TError = ErrorType<ErrorBody>>(owner: string,
    repo: string,
    params?: GetRepositoryBlameParams, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof getRepositoryBlame>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
) => {

const {query: queryOptions, request: requestOptions} = options ?? {};

  const queryKey =  queryOptions?.queryKey ?? getGetRepositoryBlameQueryKey(owner,repo,params);



    const queryFn: QueryFunction<Awaited<ReturnType<typeof getRepositoryBlame>>> = ({ signal }) => getRepositoryBlame(owner,repo,params, { signal, ...requestOptions });





   return  { queryKey, queryFn, enabled: owner !== null && owner !== undefined && repo !== null && repo !== undefined, ...queryOptions} as UseQueryOptions<Awaited<ReturnType<typeof getRepositoryBlame>>, TError, TData> & { queryKey: DataTag<QueryKey, TData, TError> }
}

export type GetRepositoryBlameQueryResult = NonNullable<Awaited<ReturnType<typeof getRepositoryBlame>>>
export type GetRepositoryBlameQueryError = ErrorType<ErrorBody>


/**
 * Scope: read.
 * @summary Read the commit that last changed each line of a file
 */
export function useGetRepositoryBlame<TData = Awaited<ReturnType<typeof getRepositoryBlame>>, TError = ErrorType<ErrorBody>>(
 owner: string,
    repo: string,
    params: undefined |  GetRepositoryBlameParams, options: { query:Partial<UseQueryOptions<Awaited<ReturnType<typeof getRepositoryBlame>>, TError, TData>> & Pick<
        DefinedInitialDataOptions<
          Awaited<ReturnType<typeof getRepositoryBlame>>,
          TError,
          Awaited<ReturnType<typeof getRepositoryBlame>>
        > , 'initialData'
      >, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  DefinedUseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: read.
 * @summary Read the commit that last changed each line of a file
 */
export function useGetRepositoryBlame<TData = Awaited<ReturnType<typeof getRepositoryBlame>>, TError = ErrorType<ErrorBody>>(
 owner: string,
    repo: string,
    params?: GetRepositoryBlameParams, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof getRepositoryBlame>>, TError, TData>> & Pick<
        UndefinedInitialDataOptions<
          Awaited<ReturnType<typeof getRepositoryBlame>>,
          TError,
          Awaited<ReturnType<typeof getRepositoryBlame>>
        > , 'initialData'
      >, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: read.
 * @summary Read the commit that last changed each line of a file
 */
export function useGetRepositoryBlame<TData = Awaited<ReturnType<typeof getRepositoryBlame>>, TError = ErrorType<ErrorBody>>(
 owner: string,
    repo: string,
    params?: GetRepositoryBlameParams, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof getRepositoryBlame>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: read.
 * @summary Read the commit that last changed each line of a file
 */
export function useGetRepositoryBlame<TData = Awaited<ReturnType<typeof getRepositoryBlame>>, TError = ErrorType<ErrorBody>>(
 owner: string,
    repo: string,
    params?: GetRepositoryBlameParams, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof getRepositoryBlame>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
 ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> } {

  const queryOptions = getGetRepositoryBlameQueryOptions(owner,repo,params,options)

  const query = useQuery(queryOptions, queryClient) as  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> };

  return withQueryKey(query, queryOptions.queryKey);
}







export const getGetRepositoryBlobUrl = (owner: string,
    repo: string,
    params?: GetRepositoryBlobParams,) => {
  const normalizedParams = new URLSearchParams();

  Object.entries(params || {}).forEach(([key, value]) => {

    if (value !== undefined) {
      normalizedParams.append(key, value === null ? 'null' : String(value))
    }
  });

  const stringifiedParams = normalizedParams.toString();

  return stringifiedParams.length > 0 ? `/api/repos/${encodeURIComponent(String(owner))}/${encodeURIComponent(String(repo))}/blob?${stringifiedParams}` : `/api/repos/${encodeURIComponent(String(owner))}/${encodeURIComponent(String(repo))}/blob`
}

/**
 * Scope: read.
 * @summary Read highlighted source or binary/large-file metadata
 */
export const getRepositoryBlob = async (owner: string,
    repo: string,
    params?: GetRepositoryBlobParams, options?: Parameters<typeof orvalFetch>[1]): Promise<BlobResponse> => {

  return orvalFetch<BlobResponse>(getGetRepositoryBlobUrl(owner,repo,params),
  {
    ...options,
    method: 'GET'


  }
);}





export const getGetRepositoryBlobQueryKey = (owner: string,
    repo: string,
    params?: GetRepositoryBlobParams,) => {
    return [
    `/api/repos/${owner}/${repo}/blob`, ...(params ? [params] : [])
    ] as const;
    }


export const getGetRepositoryBlobQueryOptions = <TData = Awaited<ReturnType<typeof getRepositoryBlob>>, TError = ErrorType<ErrorBody>>(owner: string,
    repo: string,
    params?: GetRepositoryBlobParams, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof getRepositoryBlob>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
) => {

const {query: queryOptions, request: requestOptions} = options ?? {};

  const queryKey =  queryOptions?.queryKey ?? getGetRepositoryBlobQueryKey(owner,repo,params);



    const queryFn: QueryFunction<Awaited<ReturnType<typeof getRepositoryBlob>>> = ({ signal }) => getRepositoryBlob(owner,repo,params, { signal, ...requestOptions });





   return  { queryKey, queryFn, enabled: owner !== null && owner !== undefined && repo !== null && repo !== undefined, ...queryOptions} as UseQueryOptions<Awaited<ReturnType<typeof getRepositoryBlob>>, TError, TData> & { queryKey: DataTag<QueryKey, TData, TError> }
}

export type GetRepositoryBlobQueryResult = NonNullable<Awaited<ReturnType<typeof getRepositoryBlob>>>
export type GetRepositoryBlobQueryError = ErrorType<ErrorBody>


/**
 * Scope: read.
 * @summary Read highlighted source or binary/large-file metadata
 */
export function useGetRepositoryBlob<TData = Awaited<ReturnType<typeof getRepositoryBlob>>, TError = ErrorType<ErrorBody>>(
 owner: string,
    repo: string,
    params: undefined |  GetRepositoryBlobParams, options: { query:Partial<UseQueryOptions<Awaited<ReturnType<typeof getRepositoryBlob>>, TError, TData>> & Pick<
        DefinedInitialDataOptions<
          Awaited<ReturnType<typeof getRepositoryBlob>>,
          TError,
          Awaited<ReturnType<typeof getRepositoryBlob>>
        > , 'initialData'
      >, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  DefinedUseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: read.
 * @summary Read highlighted source or binary/large-file metadata
 */
export function useGetRepositoryBlob<TData = Awaited<ReturnType<typeof getRepositoryBlob>>, TError = ErrorType<ErrorBody>>(
 owner: string,
    repo: string,
    params?: GetRepositoryBlobParams, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof getRepositoryBlob>>, TError, TData>> & Pick<
        UndefinedInitialDataOptions<
          Awaited<ReturnType<typeof getRepositoryBlob>>,
          TError,
          Awaited<ReturnType<typeof getRepositoryBlob>>
        > , 'initialData'
      >, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: read.
 * @summary Read highlighted source or binary/large-file metadata
 */
export function useGetRepositoryBlob<TData = Awaited<ReturnType<typeof getRepositoryBlob>>, TError = ErrorType<ErrorBody>>(
 owner: string,
    repo: string,
    params?: GetRepositoryBlobParams, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof getRepositoryBlob>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: read.
 * @summary Read highlighted source or binary/large-file metadata
 */
export function useGetRepositoryBlob<TData = Awaited<ReturnType<typeof getRepositoryBlob>>, TError = ErrorType<ErrorBody>>(
 owner: string,
    repo: string,
    params?: GetRepositoryBlobParams, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof getRepositoryBlob>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
 ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> } {

  const queryOptions = getGetRepositoryBlobQueryOptions(owner,repo,params,options)

  const query = useQuery(queryOptions, queryClient) as  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> };

  return withQueryKey(query, queryOptions.queryKey);
}







export const getDeleteBranchUrl = (owner: string,
    repo: string,
    params: DeleteBranchParams,) => {
  const normalizedParams = new URLSearchParams();

  Object.entries(params || {}).forEach(([key, value]) => {

    if (value !== undefined) {
      normalizedParams.append(key, value === null ? 'null' : String(value))
    }
  });

  const stringifiedParams = normalizedParams.toString();

  return stringifiedParams.length > 0 ? `/api/repos/${encodeURIComponent(String(owner))}/${encodeURIComponent(String(repo))}/branches?${stringifiedParams}` : `/api/repos/${encodeURIComponent(String(owner))}/${encodeURIComponent(String(repo))}/branches`
}

/**
 * Scope: write. Refuses the default branch and branches a rule protects from deletion. Records a push event, so pull requests and workflows see the deletion as they would a git push.
 * @summary Delete a branch
 */
export const deleteBranch = async (owner: string,
    repo: string,
    params: DeleteBranchParams, options?: Parameters<typeof orvalFetch>[1]): Promise<DeletedWithEvent> => {

  return orvalFetch<DeletedWithEvent>(getDeleteBranchUrl(owner,repo,params),
  {
    ...options,
    method: 'DELETE'


  }
);}





export const getDeleteBranchMutationKey = () => ['deleteBranch'] as const;

export const getDeleteBranchMutationOptions = <TError = ErrorType<ErrorBody>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof deleteBranch>>, TError,DeleteBranchMutationVariables, TContext>, request?: SecondParameter<typeof orvalFetch>}
): UseMutationOptions<Awaited<ReturnType<typeof deleteBranch>>, TError,DeleteBranchMutationVariables, TContext> => {

const mutationKey = getDeleteBranchMutationKey();
const {mutation: mutationOptions, request: requestOptions} = options ?
      options.mutation && 'mutationKey' in options.mutation && options.mutation.mutationKey ?
      options
      : {...options, mutation: {...options.mutation, mutationKey}}
      : {mutation: { mutationKey, }, request: undefined};




      const mutationFn: MutationFunction<Awaited<ReturnType<typeof deleteBranch>>, DeleteBranchMutationVariables> = (props) => {
          const {owner,repo,params} = props ?? {};

          return  deleteBranch(owner,repo,params,requestOptions)
        }






  return  { mutationFn, ...mutationOptions }}

    export type DeleteBranchMutationResult = NonNullable<Awaited<ReturnType<typeof deleteBranch>>>

    export type DeleteBranchMutationError = ErrorType<ErrorBody>
    export type DeleteBranchMutationVariables = {owner: string;repo: string;params: DeleteBranchParams}

    /**
 * Scope: write. Refuses the default branch and branches a rule protects from deletion. Records a push event, so pull requests and workflows see the deletion as they would a git push.
 * @summary Delete a branch
 */
export const useDeleteBranch = <TError = ErrorType<ErrorBody>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof deleteBranch>>, TError,DeleteBranchMutationVariables, TContext>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient): UseMutationResult<
        Awaited<ReturnType<typeof deleteBranch>>,
        TError,
        DeleteBranchMutationVariables,
        TContext
      > => {
      return useMutation(getDeleteBranchMutationOptions(options), queryClient);
    }

export const getListBranchesUrl = (owner: string,
    repo: string,) => {




  return `/api/repos/${encodeURIComponent(String(owner))}/${encodeURIComponent(String(repo))}/branches`
}

/**
 * Scope: read. The default branch comes first, then the most recently updated.
 * @summary List branches with their last commit and distance from the default branch
 */
export const listBranches = async (owner: string,
    repo: string, options?: Parameters<typeof orvalFetch>[1]): Promise<BranchView[]> => {

  return orvalFetch<BranchView[]>(getListBranchesUrl(owner,repo),
  {
    ...options,
    method: 'GET'


  }
);}





export const getListBranchesQueryKey = (owner: string,
    repo: string,) => {
    return [
    `/api/repos/${owner}/${repo}/branches`
    ] as const;
    }


export const getListBranchesQueryOptions = <TData = Awaited<ReturnType<typeof listBranches>>, TError = ErrorType<ErrorBody>>(owner: string,
    repo: string, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof listBranches>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
) => {

const {query: queryOptions, request: requestOptions} = options ?? {};

  const queryKey =  queryOptions?.queryKey ?? getListBranchesQueryKey(owner,repo);



    const queryFn: QueryFunction<Awaited<ReturnType<typeof listBranches>>> = ({ signal }) => listBranches(owner,repo, { signal, ...requestOptions });





   return  { queryKey, queryFn, enabled: owner !== null && owner !== undefined && repo !== null && repo !== undefined, ...queryOptions} as UseQueryOptions<Awaited<ReturnType<typeof listBranches>>, TError, TData> & { queryKey: DataTag<QueryKey, TData, TError> }
}

export type ListBranchesQueryResult = NonNullable<Awaited<ReturnType<typeof listBranches>>>
export type ListBranchesQueryError = ErrorType<ErrorBody>


/**
 * Scope: read. The default branch comes first, then the most recently updated.
 * @summary List branches with their last commit and distance from the default branch
 */
export function useListBranches<TData = Awaited<ReturnType<typeof listBranches>>, TError = ErrorType<ErrorBody>>(
 owner: string,
    repo: string, options: { query:Partial<UseQueryOptions<Awaited<ReturnType<typeof listBranches>>, TError, TData>> & Pick<
        DefinedInitialDataOptions<
          Awaited<ReturnType<typeof listBranches>>,
          TError,
          Awaited<ReturnType<typeof listBranches>>
        > , 'initialData'
      >, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  DefinedUseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: read. The default branch comes first, then the most recently updated.
 * @summary List branches with their last commit and distance from the default branch
 */
export function useListBranches<TData = Awaited<ReturnType<typeof listBranches>>, TError = ErrorType<ErrorBody>>(
 owner: string,
    repo: string, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof listBranches>>, TError, TData>> & Pick<
        UndefinedInitialDataOptions<
          Awaited<ReturnType<typeof listBranches>>,
          TError,
          Awaited<ReturnType<typeof listBranches>>
        > , 'initialData'
      >, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: read. The default branch comes first, then the most recently updated.
 * @summary List branches with their last commit and distance from the default branch
 */
export function useListBranches<TData = Awaited<ReturnType<typeof listBranches>>, TError = ErrorType<ErrorBody>>(
 owner: string,
    repo: string, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof listBranches>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: read. The default branch comes first, then the most recently updated.
 * @summary List branches with their last commit and distance from the default branch
 */
export function useListBranches<TData = Awaited<ReturnType<typeof listBranches>>, TError = ErrorType<ErrorBody>>(
 owner: string,
    repo: string, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof listBranches>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
 ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> } {

  const queryOptions = getListBranchesQueryOptions(owner,repo,options)

  const query = useQuery(queryOptions, queryClient) as  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> };

  return withQueryKey(query, queryOptions.queryKey);
}







export const getListCommitsUrl = (owner: string,
    repo: string,
    params?: ListCommitsParams,) => {
  const normalizedParams = new URLSearchParams();

  Object.entries(params || {}).forEach(([key, value]) => {

    if (value !== undefined) {
      normalizedParams.append(key, value === null ? 'null' : String(value))
    }
  });

  const stringifiedParams = normalizedParams.toString();

  return stringifiedParams.length > 0 ? `/api/repos/${encodeURIComponent(String(owner))}/${encodeURIComponent(String(repo))}/commits?${stringifiedParams}` : `/api/repos/${encodeURIComponent(String(owner))}/${encodeURIComponent(String(repo))}/commits`
}

/**
 * Scope: read.
 * @summary List commits
 */
export const listCommits = async (owner: string,
    repo: string,
    params?: ListCommitsParams, options?: Parameters<typeof orvalFetch>[1]): Promise<Commit[]> => {

  return orvalFetch<Commit[]>(getListCommitsUrl(owner,repo,params),
  {
    ...options,
    method: 'GET'


  }
);}





export const getListCommitsQueryKey = (owner: string,
    repo: string,
    params?: ListCommitsParams,) => {
    return [
    `/api/repos/${owner}/${repo}/commits`, ...(params ? [params] : [])
    ] as const;
    }


export const getListCommitsQueryOptions = <TData = Awaited<ReturnType<typeof listCommits>>, TError = ErrorType<ErrorBody>>(owner: string,
    repo: string,
    params?: ListCommitsParams, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof listCommits>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
) => {

const {query: queryOptions, request: requestOptions} = options ?? {};

  const queryKey =  queryOptions?.queryKey ?? getListCommitsQueryKey(owner,repo,params);



    const queryFn: QueryFunction<Awaited<ReturnType<typeof listCommits>>> = ({ signal }) => listCommits(owner,repo,params, { signal, ...requestOptions });





   return  { queryKey, queryFn, enabled: owner !== null && owner !== undefined && repo !== null && repo !== undefined, ...queryOptions} as UseQueryOptions<Awaited<ReturnType<typeof listCommits>>, TError, TData> & { queryKey: DataTag<QueryKey, TData, TError> }
}

export type ListCommitsQueryResult = NonNullable<Awaited<ReturnType<typeof listCommits>>>
export type ListCommitsQueryError = ErrorType<ErrorBody>


/**
 * Scope: read.
 * @summary List commits
 */
export function useListCommits<TData = Awaited<ReturnType<typeof listCommits>>, TError = ErrorType<ErrorBody>>(
 owner: string,
    repo: string,
    params: undefined |  ListCommitsParams, options: { query:Partial<UseQueryOptions<Awaited<ReturnType<typeof listCommits>>, TError, TData>> & Pick<
        DefinedInitialDataOptions<
          Awaited<ReturnType<typeof listCommits>>,
          TError,
          Awaited<ReturnType<typeof listCommits>>
        > , 'initialData'
      >, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  DefinedUseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: read.
 * @summary List commits
 */
export function useListCommits<TData = Awaited<ReturnType<typeof listCommits>>, TError = ErrorType<ErrorBody>>(
 owner: string,
    repo: string,
    params?: ListCommitsParams, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof listCommits>>, TError, TData>> & Pick<
        UndefinedInitialDataOptions<
          Awaited<ReturnType<typeof listCommits>>,
          TError,
          Awaited<ReturnType<typeof listCommits>>
        > , 'initialData'
      >, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: read.
 * @summary List commits
 */
export function useListCommits<TData = Awaited<ReturnType<typeof listCommits>>, TError = ErrorType<ErrorBody>>(
 owner: string,
    repo: string,
    params?: ListCommitsParams, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof listCommits>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: read.
 * @summary List commits
 */
export function useListCommits<TData = Awaited<ReturnType<typeof listCommits>>, TError = ErrorType<ErrorBody>>(
 owner: string,
    repo: string,
    params?: ListCommitsParams, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof listCommits>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
 ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> } {

  const queryOptions = getListCommitsQueryOptions(owner,repo,params,options)

  const query = useQuery(queryOptions, queryClient) as  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> };

  return withQueryKey(query, queryOptions.queryKey);
}







export const getGetCommitUrl = (owner: string,
    repo: string,
    rev: string,) => {




  return `/api/repos/${encodeURIComponent(String(owner))}/${encodeURIComponent(String(repo))}/commits/${encodeURIComponent(String(rev))}`
}

/**
 * Scope: read.
 * @summary Get a commit
 */
export const getCommit = async (owner: string,
    repo: string,
    rev: string, options?: Parameters<typeof orvalFetch>[1]): Promise<Commit> => {

  return orvalFetch<Commit>(getGetCommitUrl(owner,repo,rev),
  {
    ...options,
    method: 'GET'


  }
);}





export const getGetCommitQueryKey = (owner: string,
    repo: string,
    rev: string,) => {
    return [
    `/api/repos/${owner}/${repo}/commits/${rev}`
    ] as const;
    }


export const getGetCommitQueryOptions = <TData = Awaited<ReturnType<typeof getCommit>>, TError = ErrorType<ErrorBody>>(owner: string,
    repo: string,
    rev: string, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof getCommit>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
) => {

const {query: queryOptions, request: requestOptions} = options ?? {};

  const queryKey =  queryOptions?.queryKey ?? getGetCommitQueryKey(owner,repo,rev);



    const queryFn: QueryFunction<Awaited<ReturnType<typeof getCommit>>> = ({ signal }) => getCommit(owner,repo,rev, { signal, ...requestOptions });





   return  { queryKey, queryFn, enabled: owner !== null && owner !== undefined && repo !== null && repo !== undefined && rev !== null && rev !== undefined, ...queryOptions} as UseQueryOptions<Awaited<ReturnType<typeof getCommit>>, TError, TData> & { queryKey: DataTag<QueryKey, TData, TError> }
}

export type GetCommitQueryResult = NonNullable<Awaited<ReturnType<typeof getCommit>>>
export type GetCommitQueryError = ErrorType<ErrorBody>


/**
 * Scope: read.
 * @summary Get a commit
 */
export function useGetCommit<TData = Awaited<ReturnType<typeof getCommit>>, TError = ErrorType<ErrorBody>>(
 owner: string,
    repo: string,
    rev: string, options: { query:Partial<UseQueryOptions<Awaited<ReturnType<typeof getCommit>>, TError, TData>> & Pick<
        DefinedInitialDataOptions<
          Awaited<ReturnType<typeof getCommit>>,
          TError,
          Awaited<ReturnType<typeof getCommit>>
        > , 'initialData'
      >, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  DefinedUseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: read.
 * @summary Get a commit
 */
export function useGetCommit<TData = Awaited<ReturnType<typeof getCommit>>, TError = ErrorType<ErrorBody>>(
 owner: string,
    repo: string,
    rev: string, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof getCommit>>, TError, TData>> & Pick<
        UndefinedInitialDataOptions<
          Awaited<ReturnType<typeof getCommit>>,
          TError,
          Awaited<ReturnType<typeof getCommit>>
        > , 'initialData'
      >, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: read.
 * @summary Get a commit
 */
export function useGetCommit<TData = Awaited<ReturnType<typeof getCommit>>, TError = ErrorType<ErrorBody>>(
 owner: string,
    repo: string,
    rev: string, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof getCommit>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: read.
 * @summary Get a commit
 */
export function useGetCommit<TData = Awaited<ReturnType<typeof getCommit>>, TError = ErrorType<ErrorBody>>(
 owner: string,
    repo: string,
    rev: string, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof getCommit>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
 ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> } {

  const queryOptions = getGetCommitQueryOptions(owner,repo,rev,options)

  const query = useQuery(queryOptions, queryClient) as  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> };

  return withQueryKey(query, queryOptions.queryKey);
}







export const getGetCommitWorkspaceUrl = (owner: string,
    repo: string,
    rev: string,) => {




  return `/api/repos/${encodeURIComponent(String(owner))}/${encodeURIComponent(String(repo))}/commits/${encodeURIComponent(String(rev))}/view`
}

/**
 * Scope: read.
 * @summary Read a commit with checks and structured diffs
 */
export const getCommitWorkspace = async (owner: string,
    repo: string,
    rev: string, options?: Parameters<typeof orvalFetch>[1]): Promise<CommitWorkspace> => {

  return orvalFetch<CommitWorkspace>(getGetCommitWorkspaceUrl(owner,repo,rev),
  {
    ...options,
    method: 'GET'


  }
);}





export const getGetCommitWorkspaceQueryKey = (owner: string,
    repo: string,
    rev: string,) => {
    return [
    `/api/repos/${owner}/${repo}/commits/${rev}/view`
    ] as const;
    }


export const getGetCommitWorkspaceQueryOptions = <TData = Awaited<ReturnType<typeof getCommitWorkspace>>, TError = ErrorType<ErrorBody>>(owner: string,
    repo: string,
    rev: string, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof getCommitWorkspace>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
) => {

const {query: queryOptions, request: requestOptions} = options ?? {};

  const queryKey =  queryOptions?.queryKey ?? getGetCommitWorkspaceQueryKey(owner,repo,rev);



    const queryFn: QueryFunction<Awaited<ReturnType<typeof getCommitWorkspace>>> = ({ signal }) => getCommitWorkspace(owner,repo,rev, { signal, ...requestOptions });





   return  { queryKey, queryFn, enabled: owner !== null && owner !== undefined && repo !== null && repo !== undefined && rev !== null && rev !== undefined, ...queryOptions} as UseQueryOptions<Awaited<ReturnType<typeof getCommitWorkspace>>, TError, TData> & { queryKey: DataTag<QueryKey, TData, TError> }
}

export type GetCommitWorkspaceQueryResult = NonNullable<Awaited<ReturnType<typeof getCommitWorkspace>>>
export type GetCommitWorkspaceQueryError = ErrorType<ErrorBody>


/**
 * Scope: read.
 * @summary Read a commit with checks and structured diffs
 */
export function useGetCommitWorkspace<TData = Awaited<ReturnType<typeof getCommitWorkspace>>, TError = ErrorType<ErrorBody>>(
 owner: string,
    repo: string,
    rev: string, options: { query:Partial<UseQueryOptions<Awaited<ReturnType<typeof getCommitWorkspace>>, TError, TData>> & Pick<
        DefinedInitialDataOptions<
          Awaited<ReturnType<typeof getCommitWorkspace>>,
          TError,
          Awaited<ReturnType<typeof getCommitWorkspace>>
        > , 'initialData'
      >, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  DefinedUseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: read.
 * @summary Read a commit with checks and structured diffs
 */
export function useGetCommitWorkspace<TData = Awaited<ReturnType<typeof getCommitWorkspace>>, TError = ErrorType<ErrorBody>>(
 owner: string,
    repo: string,
    rev: string, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof getCommitWorkspace>>, TError, TData>> & Pick<
        UndefinedInitialDataOptions<
          Awaited<ReturnType<typeof getCommitWorkspace>>,
          TError,
          Awaited<ReturnType<typeof getCommitWorkspace>>
        > , 'initialData'
      >, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: read.
 * @summary Read a commit with checks and structured diffs
 */
export function useGetCommitWorkspace<TData = Awaited<ReturnType<typeof getCommitWorkspace>>, TError = ErrorType<ErrorBody>>(
 owner: string,
    repo: string,
    rev: string, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof getCommitWorkspace>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: read.
 * @summary Read a commit with checks and structured diffs
 */
export function useGetCommitWorkspace<TData = Awaited<ReturnType<typeof getCommitWorkspace>>, TError = ErrorType<ErrorBody>>(
 owner: string,
    repo: string,
    rev: string, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof getCommitWorkspace>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
 ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> } {

  const queryOptions = getGetCommitWorkspaceQueryOptions(owner,repo,rev,options)

  const query = useQuery(queryOptions, queryClient) as  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> };

  return withQueryKey(query, queryOptions.queryKey);
}







export const getCompareRefsUrl = (owner: string,
    repo: string,
    params: CompareRefsParams,) => {
  const normalizedParams = new URLSearchParams();

  Object.entries(params || {}).forEach(([key, value]) => {

    if (value !== undefined) {
      normalizedParams.append(key, value === null ? 'null' : String(value))
    }
  });

  const stringifiedParams = normalizedParams.toString();

  return stringifiedParams.length > 0 ? `/api/repos/${encodeURIComponent(String(owner))}/${encodeURIComponent(String(repo))}/compare?${stringifiedParams}` : `/api/repos/${encodeURIComponent(String(owner))}/${encodeURIComponent(String(repo))}/compare`
}

/**
 * Scope: read.
 * @summary Compare two refs: the commits head adds and the files it changes
 */
export const compareRefs = async (owner: string,
    repo: string,
    params: CompareRefsParams, options?: Parameters<typeof orvalFetch>[1]): Promise<CompareView> => {

  return orvalFetch<CompareView>(getCompareRefsUrl(owner,repo,params),
  {
    ...options,
    method: 'GET'


  }
);}





export const getCompareRefsQueryKey = (owner: string,
    repo: string,
    params?: CompareRefsParams,) => {
    return [
    `/api/repos/${owner}/${repo}/compare`, ...(params ? [params] : [])
    ] as const;
    }


export const getCompareRefsQueryOptions = <TData = Awaited<ReturnType<typeof compareRefs>>, TError = ErrorType<ErrorBody>>(owner: string,
    repo: string,
    params: CompareRefsParams, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof compareRefs>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
) => {

const {query: queryOptions, request: requestOptions} = options ?? {};

  const queryKey =  queryOptions?.queryKey ?? getCompareRefsQueryKey(owner,repo,params);



    const queryFn: QueryFunction<Awaited<ReturnType<typeof compareRefs>>> = ({ signal }) => compareRefs(owner,repo,params, { signal, ...requestOptions });





   return  { queryKey, queryFn, enabled: owner !== null && owner !== undefined && repo !== null && repo !== undefined, ...queryOptions} as UseQueryOptions<Awaited<ReturnType<typeof compareRefs>>, TError, TData> & { queryKey: DataTag<QueryKey, TData, TError> }
}

export type CompareRefsQueryResult = NonNullable<Awaited<ReturnType<typeof compareRefs>>>
export type CompareRefsQueryError = ErrorType<ErrorBody>


/**
 * Scope: read.
 * @summary Compare two refs: the commits head adds and the files it changes
 */
export function useCompareRefs<TData = Awaited<ReturnType<typeof compareRefs>>, TError = ErrorType<ErrorBody>>(
 owner: string,
    repo: string,
    params: CompareRefsParams, options: { query:Partial<UseQueryOptions<Awaited<ReturnType<typeof compareRefs>>, TError, TData>> & Pick<
        DefinedInitialDataOptions<
          Awaited<ReturnType<typeof compareRefs>>,
          TError,
          Awaited<ReturnType<typeof compareRefs>>
        > , 'initialData'
      >, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  DefinedUseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: read.
 * @summary Compare two refs: the commits head adds and the files it changes
 */
export function useCompareRefs<TData = Awaited<ReturnType<typeof compareRefs>>, TError = ErrorType<ErrorBody>>(
 owner: string,
    repo: string,
    params: CompareRefsParams, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof compareRefs>>, TError, TData>> & Pick<
        UndefinedInitialDataOptions<
          Awaited<ReturnType<typeof compareRefs>>,
          TError,
          Awaited<ReturnType<typeof compareRefs>>
        > , 'initialData'
      >, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: read.
 * @summary Compare two refs: the commits head adds and the files it changes
 */
export function useCompareRefs<TData = Awaited<ReturnType<typeof compareRefs>>, TError = ErrorType<ErrorBody>>(
 owner: string,
    repo: string,
    params: CompareRefsParams, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof compareRefs>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: read.
 * @summary Compare two refs: the commits head adds and the files it changes
 */
export function useCompareRefs<TData = Awaited<ReturnType<typeof compareRefs>>, TError = ErrorType<ErrorBody>>(
 owner: string,
    repo: string,
    params: CompareRefsParams, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof compareRefs>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
 ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> } {

  const queryOptions = getCompareRefsQueryOptions(owner,repo,params,options)

  const query = useQuery(queryOptions, queryClient) as  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> };

  return withQueryKey(query, queryOptions.queryKey);
}







export const getGetCompareDiffUrl = (owner: string,
    repo: string,
    params: GetCompareDiffParams,) => {
  const normalizedParams = new URLSearchParams();

  Object.entries(params || {}).forEach(([key, value]) => {

    if (value !== undefined) {
      normalizedParams.append(key, value === null ? 'null' : String(value))
    }
  });

  const stringifiedParams = normalizedParams.toString();

  return stringifiedParams.length > 0 ? `/api/repos/${encodeURIComponent(String(owner))}/${encodeURIComponent(String(repo))}/compare/diff?${stringifiedParams}` : `/api/repos/${encodeURIComponent(String(owner))}/${encodeURIComponent(String(repo))}/compare/diff`
}

/**
 * Scope: read.
 * @summary The unified diff of head since its merge base with base
 */
export const getCompareDiff = async (owner: string,
    repo: string,
    params: GetCompareDiffParams, options?: Parameters<typeof orvalFetch>[1]): Promise<string> => {

  return orvalFetch<string>(getGetCompareDiffUrl(owner,repo,params),
  {
    ...options,
    method: 'GET'


  }
);}





export const getGetCompareDiffQueryKey = (owner: string,
    repo: string,
    params?: GetCompareDiffParams,) => {
    return [
    `/api/repos/${owner}/${repo}/compare/diff`, ...(params ? [params] : [])
    ] as const;
    }


export const getGetCompareDiffQueryOptions = <TData = Awaited<ReturnType<typeof getCompareDiff>>, TError = ErrorType<ErrorBody>>(owner: string,
    repo: string,
    params: GetCompareDiffParams, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof getCompareDiff>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
) => {

const {query: queryOptions, request: requestOptions} = options ?? {};

  const queryKey =  queryOptions?.queryKey ?? getGetCompareDiffQueryKey(owner,repo,params);



    const queryFn: QueryFunction<Awaited<ReturnType<typeof getCompareDiff>>> = ({ signal }) => getCompareDiff(owner,repo,params, { signal, ...requestOptions });





   return  { queryKey, queryFn, enabled: owner !== null && owner !== undefined && repo !== null && repo !== undefined, ...queryOptions} as UseQueryOptions<Awaited<ReturnType<typeof getCompareDiff>>, TError, TData> & { queryKey: DataTag<QueryKey, TData, TError> }
}

export type GetCompareDiffQueryResult = NonNullable<Awaited<ReturnType<typeof getCompareDiff>>>
export type GetCompareDiffQueryError = ErrorType<ErrorBody>


/**
 * Scope: read.
 * @summary The unified diff of head since its merge base with base
 */
export function useGetCompareDiff<TData = Awaited<ReturnType<typeof getCompareDiff>>, TError = ErrorType<ErrorBody>>(
 owner: string,
    repo: string,
    params: GetCompareDiffParams, options: { query:Partial<UseQueryOptions<Awaited<ReturnType<typeof getCompareDiff>>, TError, TData>> & Pick<
        DefinedInitialDataOptions<
          Awaited<ReturnType<typeof getCompareDiff>>,
          TError,
          Awaited<ReturnType<typeof getCompareDiff>>
        > , 'initialData'
      >, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  DefinedUseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: read.
 * @summary The unified diff of head since its merge base with base
 */
export function useGetCompareDiff<TData = Awaited<ReturnType<typeof getCompareDiff>>, TError = ErrorType<ErrorBody>>(
 owner: string,
    repo: string,
    params: GetCompareDiffParams, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof getCompareDiff>>, TError, TData>> & Pick<
        UndefinedInitialDataOptions<
          Awaited<ReturnType<typeof getCompareDiff>>,
          TError,
          Awaited<ReturnType<typeof getCompareDiff>>
        > , 'initialData'
      >, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: read.
 * @summary The unified diff of head since its merge base with base
 */
export function useGetCompareDiff<TData = Awaited<ReturnType<typeof getCompareDiff>>, TError = ErrorType<ErrorBody>>(
 owner: string,
    repo: string,
    params: GetCompareDiffParams, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof getCompareDiff>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: read.
 * @summary The unified diff of head since its merge base with base
 */
export function useGetCompareDiff<TData = Awaited<ReturnType<typeof getCompareDiff>>, TError = ErrorType<ErrorBody>>(
 owner: string,
    repo: string,
    params: GetCompareDiffParams, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof getCompareDiff>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
 ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> } {

  const queryOptions = getGetCompareDiffQueryOptions(owner,repo,params,options)

  const query = useQuery(queryOptions, queryClient) as  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> };

  return withQueryKey(query, queryOptions.queryKey);
}







export const getGetCompareWorkspaceUrl = (owner: string,
    repo: string,
    params: GetCompareWorkspaceParams,) => {
  const normalizedParams = new URLSearchParams();

  Object.entries(params || {}).forEach(([key, value]) => {

    if (value !== undefined) {
      normalizedParams.append(key, value === null ? 'null' : String(value))
    }
  });

  const stringifiedParams = normalizedParams.toString();

  return stringifiedParams.length > 0 ? `/api/repos/${encodeURIComponent(String(owner))}/${encodeURIComponent(String(repo))}/compare/view?${stringifiedParams}` : `/api/repos/${encodeURIComponent(String(owner))}/${encodeURIComponent(String(repo))}/compare/view`
}

/**
 * Scope: read.
 * @summary Compare two refs: the commits head adds and structured diffs
 */
export const getCompareWorkspace = async (owner: string,
    repo: string,
    params: GetCompareWorkspaceParams, options?: Parameters<typeof orvalFetch>[1]): Promise<CompareWorkspace> => {

  return orvalFetch<CompareWorkspace>(getGetCompareWorkspaceUrl(owner,repo,params),
  {
    ...options,
    method: 'GET'


  }
);}





export const getGetCompareWorkspaceQueryKey = (owner: string,
    repo: string,
    params?: GetCompareWorkspaceParams,) => {
    return [
    `/api/repos/${owner}/${repo}/compare/view`, ...(params ? [params] : [])
    ] as const;
    }


export const getGetCompareWorkspaceQueryOptions = <TData = Awaited<ReturnType<typeof getCompareWorkspace>>, TError = ErrorType<ErrorBody>>(owner: string,
    repo: string,
    params: GetCompareWorkspaceParams, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof getCompareWorkspace>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
) => {

const {query: queryOptions, request: requestOptions} = options ?? {};

  const queryKey =  queryOptions?.queryKey ?? getGetCompareWorkspaceQueryKey(owner,repo,params);



    const queryFn: QueryFunction<Awaited<ReturnType<typeof getCompareWorkspace>>> = ({ signal }) => getCompareWorkspace(owner,repo,params, { signal, ...requestOptions });





   return  { queryKey, queryFn, enabled: owner !== null && owner !== undefined && repo !== null && repo !== undefined, ...queryOptions} as UseQueryOptions<Awaited<ReturnType<typeof getCompareWorkspace>>, TError, TData> & { queryKey: DataTag<QueryKey, TData, TError> }
}

export type GetCompareWorkspaceQueryResult = NonNullable<Awaited<ReturnType<typeof getCompareWorkspace>>>
export type GetCompareWorkspaceQueryError = ErrorType<ErrorBody>


/**
 * Scope: read.
 * @summary Compare two refs: the commits head adds and structured diffs
 */
export function useGetCompareWorkspace<TData = Awaited<ReturnType<typeof getCompareWorkspace>>, TError = ErrorType<ErrorBody>>(
 owner: string,
    repo: string,
    params: GetCompareWorkspaceParams, options: { query:Partial<UseQueryOptions<Awaited<ReturnType<typeof getCompareWorkspace>>, TError, TData>> & Pick<
        DefinedInitialDataOptions<
          Awaited<ReturnType<typeof getCompareWorkspace>>,
          TError,
          Awaited<ReturnType<typeof getCompareWorkspace>>
        > , 'initialData'
      >, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  DefinedUseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: read.
 * @summary Compare two refs: the commits head adds and structured diffs
 */
export function useGetCompareWorkspace<TData = Awaited<ReturnType<typeof getCompareWorkspace>>, TError = ErrorType<ErrorBody>>(
 owner: string,
    repo: string,
    params: GetCompareWorkspaceParams, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof getCompareWorkspace>>, TError, TData>> & Pick<
        UndefinedInitialDataOptions<
          Awaited<ReturnType<typeof getCompareWorkspace>>,
          TError,
          Awaited<ReturnType<typeof getCompareWorkspace>>
        > , 'initialData'
      >, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: read.
 * @summary Compare two refs: the commits head adds and structured diffs
 */
export function useGetCompareWorkspace<TData = Awaited<ReturnType<typeof getCompareWorkspace>>, TError = ErrorType<ErrorBody>>(
 owner: string,
    repo: string,
    params: GetCompareWorkspaceParams, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof getCompareWorkspace>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: read.
 * @summary Compare two refs: the commits head adds and structured diffs
 */
export function useGetCompareWorkspace<TData = Awaited<ReturnType<typeof getCompareWorkspace>>, TError = ErrorType<ErrorBody>>(
 owner: string,
    repo: string,
    params: GetCompareWorkspaceParams, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof getCompareWorkspace>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
 ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> } {

  const queryOptions = getGetCompareWorkspaceQueryOptions(owner,repo,params,options)

  const query = useQuery(queryOptions, queryClient) as  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> };

  return withQueryKey(query, queryOptions.queryKey);
}







export const getListRepositoryFilesUrl = (owner: string,
    repo: string,
    params?: ListRepositoryFilesParams,) => {
  const normalizedParams = new URLSearchParams();

  Object.entries(params || {}).forEach(([key, value]) => {

    if (value !== undefined) {
      normalizedParams.append(key, value === null ? 'null' : String(value))
    }
  });

  const stringifiedParams = normalizedParams.toString();

  return stringifiedParams.length > 0 ? `/api/repos/${encodeURIComponent(String(owner))}/${encodeURIComponent(String(repo))}/files?${stringifiedParams}` : `/api/repos/${encodeURIComponent(String(owner))}/${encodeURIComponent(String(repo))}/files`
}

/**
 * Scope: read.
 * @summary List recursive file paths for the file finder
 */
export const listRepositoryFiles = async (owner: string,
    repo: string,
    params?: ListRepositoryFilesParams, options?: Parameters<typeof orvalFetch>[1]): Promise<string[]> => {

  return orvalFetch<string[]>(getListRepositoryFilesUrl(owner,repo,params),
  {
    ...options,
    method: 'GET'


  }
);}





export const getListRepositoryFilesQueryKey = (owner: string,
    repo: string,
    params?: ListRepositoryFilesParams,) => {
    return [
    `/api/repos/${owner}/${repo}/files`, ...(params ? [params] : [])
    ] as const;
    }


export const getListRepositoryFilesQueryOptions = <TData = Awaited<ReturnType<typeof listRepositoryFiles>>, TError = ErrorType<ErrorBody>>(owner: string,
    repo: string,
    params?: ListRepositoryFilesParams, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof listRepositoryFiles>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
) => {

const {query: queryOptions, request: requestOptions} = options ?? {};

  const queryKey =  queryOptions?.queryKey ?? getListRepositoryFilesQueryKey(owner,repo,params);



    const queryFn: QueryFunction<Awaited<ReturnType<typeof listRepositoryFiles>>> = ({ signal }) => listRepositoryFiles(owner,repo,params, { signal, ...requestOptions });





   return  { queryKey, queryFn, enabled: owner !== null && owner !== undefined && repo !== null && repo !== undefined, ...queryOptions} as UseQueryOptions<Awaited<ReturnType<typeof listRepositoryFiles>>, TError, TData> & { queryKey: DataTag<QueryKey, TData, TError> }
}

export type ListRepositoryFilesQueryResult = NonNullable<Awaited<ReturnType<typeof listRepositoryFiles>>>
export type ListRepositoryFilesQueryError = ErrorType<ErrorBody>


/**
 * Scope: read.
 * @summary List recursive file paths for the file finder
 */
export function useListRepositoryFiles<TData = Awaited<ReturnType<typeof listRepositoryFiles>>, TError = ErrorType<ErrorBody>>(
 owner: string,
    repo: string,
    params: undefined |  ListRepositoryFilesParams, options: { query:Partial<UseQueryOptions<Awaited<ReturnType<typeof listRepositoryFiles>>, TError, TData>> & Pick<
        DefinedInitialDataOptions<
          Awaited<ReturnType<typeof listRepositoryFiles>>,
          TError,
          Awaited<ReturnType<typeof listRepositoryFiles>>
        > , 'initialData'
      >, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  DefinedUseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: read.
 * @summary List recursive file paths for the file finder
 */
export function useListRepositoryFiles<TData = Awaited<ReturnType<typeof listRepositoryFiles>>, TError = ErrorType<ErrorBody>>(
 owner: string,
    repo: string,
    params?: ListRepositoryFilesParams, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof listRepositoryFiles>>, TError, TData>> & Pick<
        UndefinedInitialDataOptions<
          Awaited<ReturnType<typeof listRepositoryFiles>>,
          TError,
          Awaited<ReturnType<typeof listRepositoryFiles>>
        > , 'initialData'
      >, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: read.
 * @summary List recursive file paths for the file finder
 */
export function useListRepositoryFiles<TData = Awaited<ReturnType<typeof listRepositoryFiles>>, TError = ErrorType<ErrorBody>>(
 owner: string,
    repo: string,
    params?: ListRepositoryFilesParams, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof listRepositoryFiles>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: read.
 * @summary List recursive file paths for the file finder
 */
export function useListRepositoryFiles<TData = Awaited<ReturnType<typeof listRepositoryFiles>>, TError = ErrorType<ErrorBody>>(
 owner: string,
    repo: string,
    params?: ListRepositoryFilesParams, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof listRepositoryFiles>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
 ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> } {

  const queryOptions = getListRepositoryFilesQueryOptions(owner,repo,params,options)

  const query = useQuery(queryOptions, queryClient) as  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> };

  return withQueryKey(query, queryOptions.queryKey);
}







export const getListImagesUrl = (owner: string,
    repo: string,) => {




  return `/api/repos/${encodeURIComponent(String(owner))}/${encodeURIComponent(String(repo))}/images`
}

/**
 * Scope: read. Images are pushed and pulled through the OCI distribution API at /v2/.
 * @summary List container image tags
 */
export const listImages = async (owner: string,
    repo: string, options?: Parameters<typeof orvalFetch>[1]): Promise<Image[]> => {

  return orvalFetch<Image[]>(getListImagesUrl(owner,repo),
  {
    ...options,
    method: 'GET'


  }
);}





export const getListImagesQueryKey = (owner: string,
    repo: string,) => {
    return [
    `/api/repos/${owner}/${repo}/images`
    ] as const;
    }


export const getListImagesQueryOptions = <TData = Awaited<ReturnType<typeof listImages>>, TError = ErrorType<ErrorBody>>(owner: string,
    repo: string, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof listImages>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
) => {

const {query: queryOptions, request: requestOptions} = options ?? {};

  const queryKey =  queryOptions?.queryKey ?? getListImagesQueryKey(owner,repo);



    const queryFn: QueryFunction<Awaited<ReturnType<typeof listImages>>> = ({ signal }) => listImages(owner,repo, { signal, ...requestOptions });





   return  { queryKey, queryFn, enabled: owner !== null && owner !== undefined && repo !== null && repo !== undefined, ...queryOptions} as UseQueryOptions<Awaited<ReturnType<typeof listImages>>, TError, TData> & { queryKey: DataTag<QueryKey, TData, TError> }
}

export type ListImagesQueryResult = NonNullable<Awaited<ReturnType<typeof listImages>>>
export type ListImagesQueryError = ErrorType<ErrorBody>


/**
 * Scope: read. Images are pushed and pulled through the OCI distribution API at /v2/.
 * @summary List container image tags
 */
export function useListImages<TData = Awaited<ReturnType<typeof listImages>>, TError = ErrorType<ErrorBody>>(
 owner: string,
    repo: string, options: { query:Partial<UseQueryOptions<Awaited<ReturnType<typeof listImages>>, TError, TData>> & Pick<
        DefinedInitialDataOptions<
          Awaited<ReturnType<typeof listImages>>,
          TError,
          Awaited<ReturnType<typeof listImages>>
        > , 'initialData'
      >, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  DefinedUseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: read. Images are pushed and pulled through the OCI distribution API at /v2/.
 * @summary List container image tags
 */
export function useListImages<TData = Awaited<ReturnType<typeof listImages>>, TError = ErrorType<ErrorBody>>(
 owner: string,
    repo: string, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof listImages>>, TError, TData>> & Pick<
        UndefinedInitialDataOptions<
          Awaited<ReturnType<typeof listImages>>,
          TError,
          Awaited<ReturnType<typeof listImages>>
        > , 'initialData'
      >, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: read. Images are pushed and pulled through the OCI distribution API at /v2/.
 * @summary List container image tags
 */
export function useListImages<TData = Awaited<ReturnType<typeof listImages>>, TError = ErrorType<ErrorBody>>(
 owner: string,
    repo: string, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof listImages>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: read. Images are pushed and pulled through the OCI distribution API at /v2/.
 * @summary List container image tags
 */
export function useListImages<TData = Awaited<ReturnType<typeof listImages>>, TError = ErrorType<ErrorBody>>(
 owner: string,
    repo: string, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof listImages>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
 ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> } {

  const queryOptions = getListImagesQueryOptions(owner,repo,options)

  const query = useQuery(queryOptions, queryClient) as  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> };

  return withQueryKey(query, queryOptions.queryKey);
}







export const getListIssuesUrl = (owner: string,
    repo: string,
    params?: ListIssuesParams,) => {
  const normalizedParams = new URLSearchParams();

  Object.entries(params || {}).forEach(([key, value]) => {
    const explodeParameters = ["label","assignee"];

    if (Array.isArray(value) && explodeParameters.includes(key)) {
      value.forEach((v) => {
        normalizedParams.append(key, v === null ? 'null' : String(v));
      });
      return;
    }

    if (value !== undefined) {
      normalizedParams.append(key, value === null ? 'null' : String(value))
    }
  });

  const stringifiedParams = normalizedParams.toString();

  return stringifiedParams.length > 0 ? `/api/repos/${encodeURIComponent(String(owner))}/${encodeURIComponent(String(repo))}/issues?${stringifiedParams}` : `/api/repos/${encodeURIComponent(String(owner))}/${encodeURIComponent(String(repo))}/issues`
}

/**
 * Scope: read.
 * @summary List issues
 */
export const listIssues = async (owner: string,
    repo: string,
    params?: ListIssuesParams, options?: Parameters<typeof orvalFetch>[1]): Promise<Item[]> => {

  return orvalFetch<Item[]>(getListIssuesUrl(owner,repo,params),
  {
    ...options,
    method: 'GET'


  }
);}





export const getListIssuesQueryKey = (owner: string,
    repo: string,
    params?: ListIssuesParams,) => {
    return [
    `/api/repos/${owner}/${repo}/issues`, ...(params ? [params] : [])
    ] as const;
    }


export const getListIssuesQueryOptions = <TData = Awaited<ReturnType<typeof listIssues>>, TError = ErrorType<ErrorBody>>(owner: string,
    repo: string,
    params?: ListIssuesParams, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof listIssues>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
) => {

const {query: queryOptions, request: requestOptions} = options ?? {};

  const queryKey =  queryOptions?.queryKey ?? getListIssuesQueryKey(owner,repo,params);



    const queryFn: QueryFunction<Awaited<ReturnType<typeof listIssues>>> = ({ signal }) => listIssues(owner,repo,params, { signal, ...requestOptions });





   return  { queryKey, queryFn, enabled: owner !== null && owner !== undefined && repo !== null && repo !== undefined, ...queryOptions} as UseQueryOptions<Awaited<ReturnType<typeof listIssues>>, TError, TData> & { queryKey: DataTag<QueryKey, TData, TError> }
}

export type ListIssuesQueryResult = NonNullable<Awaited<ReturnType<typeof listIssues>>>
export type ListIssuesQueryError = ErrorType<ErrorBody>


/**
 * Scope: read.
 * @summary List issues
 */
export function useListIssues<TData = Awaited<ReturnType<typeof listIssues>>, TError = ErrorType<ErrorBody>>(
 owner: string,
    repo: string,
    params: undefined |  ListIssuesParams, options: { query:Partial<UseQueryOptions<Awaited<ReturnType<typeof listIssues>>, TError, TData>> & Pick<
        DefinedInitialDataOptions<
          Awaited<ReturnType<typeof listIssues>>,
          TError,
          Awaited<ReturnType<typeof listIssues>>
        > , 'initialData'
      >, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  DefinedUseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: read.
 * @summary List issues
 */
export function useListIssues<TData = Awaited<ReturnType<typeof listIssues>>, TError = ErrorType<ErrorBody>>(
 owner: string,
    repo: string,
    params?: ListIssuesParams, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof listIssues>>, TError, TData>> & Pick<
        UndefinedInitialDataOptions<
          Awaited<ReturnType<typeof listIssues>>,
          TError,
          Awaited<ReturnType<typeof listIssues>>
        > , 'initialData'
      >, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: read.
 * @summary List issues
 */
export function useListIssues<TData = Awaited<ReturnType<typeof listIssues>>, TError = ErrorType<ErrorBody>>(
 owner: string,
    repo: string,
    params?: ListIssuesParams, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof listIssues>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: read.
 * @summary List issues
 */
export function useListIssues<TData = Awaited<ReturnType<typeof listIssues>>, TError = ErrorType<ErrorBody>>(
 owner: string,
    repo: string,
    params?: ListIssuesParams, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof listIssues>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
 ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> } {

  const queryOptions = getListIssuesQueryOptions(owner,repo,params,options)

  const query = useQuery(queryOptions, queryClient) as  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> };

  return withQueryKey(query, queryOptions.queryKey);
}







export const getCreateIssueUrl = (owner: string,
    repo: string,) => {




  return `/api/repos/${encodeURIComponent(String(owner))}/${encodeURIComponent(String(repo))}/issues`
}

/**
 * Scope: write.
 * @summary Open an issue
 */
export const createIssue = async (owner: string,
    repo: string,
    createIssueRequest: CreateIssueRequest, options?: Parameters<typeof orvalFetch>[1]): Promise<ItemWrite> => {

    const getHeaders = (h?: NonNullable<RequestInit['headers']>): Record<string, string | readonly string[]> => {
    if (!h) return {};
    if (h instanceof Headers) return Object.fromEntries(h.entries());
    if (Symbol.iterator in h) {
      return Object.fromEntries(
        Array.from(h as Iterable<Iterable<string>>, (entry) => Array.from(entry) as [string, string]),
      );
    }
    const headers: Record<string, string | readonly string[]> = {};
    for (const [name, value] of Object.entries<string | readonly string[] | undefined>(h)) {
      if (value !== undefined) headers[name] = value;
    }
    return headers;
  };
return orvalFetch<ItemWrite>(getCreateIssueUrl(owner,repo),
  {
    ...options,
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...getHeaders(options?.headers) },
    body: JSON.stringify(createIssueRequest)
  }
);}





export const getCreateIssueMutationKey = () => ['createIssue'] as const;

export const getCreateIssueMutationOptions = <TError = ErrorType<ErrorBody>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof createIssue>>, TError,CreateIssueMutationVariables, TContext>, request?: SecondParameter<typeof orvalFetch>}
): UseMutationOptions<Awaited<ReturnType<typeof createIssue>>, TError,CreateIssueMutationVariables, TContext> => {

const mutationKey = getCreateIssueMutationKey();
const {mutation: mutationOptions, request: requestOptions} = options ?
      options.mutation && 'mutationKey' in options.mutation && options.mutation.mutationKey ?
      options
      : {...options, mutation: {...options.mutation, mutationKey}}
      : {mutation: { mutationKey, }, request: undefined};




      const mutationFn: MutationFunction<Awaited<ReturnType<typeof createIssue>>, CreateIssueMutationVariables> = (props) => {
          const {owner,repo,data} = props ?? {};

          return  createIssue(owner,repo,data,requestOptions)
        }






  return  { mutationFn, ...mutationOptions }}

    export type CreateIssueMutationResult = NonNullable<Awaited<ReturnType<typeof createIssue>>>
    export type CreateIssueMutationBody = CreateIssueRequest
    export type CreateIssueMutationError = ErrorType<ErrorBody>
    export type CreateIssueMutationVariables = {owner: string;repo: string;data: CreateIssueRequest}

    /**
 * Scope: write.
 * @summary Open an issue
 */
export const useCreateIssue = <TError = ErrorType<ErrorBody>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof createIssue>>, TError,CreateIssueMutationVariables, TContext>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient): UseMutationResult<
        Awaited<ReturnType<typeof createIssue>>,
        TError,
        CreateIssueMutationVariables,
        TContext
      > => {
      return useMutation(getCreateIssueMutationOptions(options), queryClient);
    }

export const getGetIssueUrl = (owner: string,
    repo: string,
    number: number,) => {




  return `/api/repos/${encodeURIComponent(String(owner))}/${encodeURIComponent(String(repo))}/issues/${encodeURIComponent(String(number))}`
}

/**
 * Scope: read.
 * @summary Get an issue with its comments
 */
export const getIssue = async (owner: string,
    repo: string,
    number: number, options?: Parameters<typeof orvalFetch>[1]): Promise<ItemView> => {

  return orvalFetch<ItemView>(getGetIssueUrl(owner,repo,number),
  {
    ...options,
    method: 'GET'


  }
);}





export const getGetIssueQueryKey = (owner: string,
    repo: string,
    number: number,) => {
    return [
    `/api/repos/${owner}/${repo}/issues/${number}`
    ] as const;
    }


export const getGetIssueQueryOptions = <TData = Awaited<ReturnType<typeof getIssue>>, TError = ErrorType<ErrorBody>>(owner: string,
    repo: string,
    number: number, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof getIssue>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
) => {

const {query: queryOptions, request: requestOptions} = options ?? {};

  const queryKey =  queryOptions?.queryKey ?? getGetIssueQueryKey(owner,repo,number);



    const queryFn: QueryFunction<Awaited<ReturnType<typeof getIssue>>> = ({ signal }) => getIssue(owner,repo,number, { signal, ...requestOptions });





   return  { queryKey, queryFn, enabled: owner !== null && owner !== undefined && repo !== null && repo !== undefined && number !== null && number !== undefined, ...queryOptions} as UseQueryOptions<Awaited<ReturnType<typeof getIssue>>, TError, TData> & { queryKey: DataTag<QueryKey, TData, TError> }
}

export type GetIssueQueryResult = NonNullable<Awaited<ReturnType<typeof getIssue>>>
export type GetIssueQueryError = ErrorType<ErrorBody>


/**
 * Scope: read.
 * @summary Get an issue with its comments
 */
export function useGetIssue<TData = Awaited<ReturnType<typeof getIssue>>, TError = ErrorType<ErrorBody>>(
 owner: string,
    repo: string,
    number: number, options: { query:Partial<UseQueryOptions<Awaited<ReturnType<typeof getIssue>>, TError, TData>> & Pick<
        DefinedInitialDataOptions<
          Awaited<ReturnType<typeof getIssue>>,
          TError,
          Awaited<ReturnType<typeof getIssue>>
        > , 'initialData'
      >, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  DefinedUseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: read.
 * @summary Get an issue with its comments
 */
export function useGetIssue<TData = Awaited<ReturnType<typeof getIssue>>, TError = ErrorType<ErrorBody>>(
 owner: string,
    repo: string,
    number: number, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof getIssue>>, TError, TData>> & Pick<
        UndefinedInitialDataOptions<
          Awaited<ReturnType<typeof getIssue>>,
          TError,
          Awaited<ReturnType<typeof getIssue>>
        > , 'initialData'
      >, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: read.
 * @summary Get an issue with its comments
 */
export function useGetIssue<TData = Awaited<ReturnType<typeof getIssue>>, TError = ErrorType<ErrorBody>>(
 owner: string,
    repo: string,
    number: number, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof getIssue>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: read.
 * @summary Get an issue with its comments
 */
export function useGetIssue<TData = Awaited<ReturnType<typeof getIssue>>, TError = ErrorType<ErrorBody>>(
 owner: string,
    repo: string,
    number: number, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof getIssue>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
 ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> } {

  const queryOptions = getGetIssueQueryOptions(owner,repo,number,options)

  const query = useQuery(queryOptions, queryClient) as  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> };

  return withQueryKey(query, queryOptions.queryKey);
}







export const getEditIssueUrl = (owner: string,
    repo: string,
    number: number,) => {




  return `/api/repos/${encodeURIComponent(String(owner))}/${encodeURIComponent(String(repo))}/issues/${encodeURIComponent(String(number))}`
}

/**
 * Scope: write. Each change is recorded as its own event; event_id is the last one.
 * @summary Edit an issue
 */
export const editIssue = async (owner: string,
    repo: string,
    number: number,
    editItemRequest: EditItemRequest, options?: Parameters<typeof orvalFetch>[1]): Promise<ItemWrite> => {

    const getHeaders = (h?: NonNullable<RequestInit['headers']>): Record<string, string | readonly string[]> => {
    if (!h) return {};
    if (h instanceof Headers) return Object.fromEntries(h.entries());
    if (Symbol.iterator in h) {
      return Object.fromEntries(
        Array.from(h as Iterable<Iterable<string>>, (entry) => Array.from(entry) as [string, string]),
      );
    }
    const headers: Record<string, string | readonly string[]> = {};
    for (const [name, value] of Object.entries<string | readonly string[] | undefined>(h)) {
      if (value !== undefined) headers[name] = value;
    }
    return headers;
  };
return orvalFetch<ItemWrite>(getEditIssueUrl(owner,repo,number),
  {
    ...options,
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', ...getHeaders(options?.headers) },
    body: JSON.stringify(editItemRequest)
  }
);}





export const getEditIssueMutationKey = () => ['editIssue'] as const;

export const getEditIssueMutationOptions = <TError = ErrorType<ErrorBody>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof editIssue>>, TError,EditIssueMutationVariables, TContext>, request?: SecondParameter<typeof orvalFetch>}
): UseMutationOptions<Awaited<ReturnType<typeof editIssue>>, TError,EditIssueMutationVariables, TContext> => {

const mutationKey = getEditIssueMutationKey();
const {mutation: mutationOptions, request: requestOptions} = options ?
      options.mutation && 'mutationKey' in options.mutation && options.mutation.mutationKey ?
      options
      : {...options, mutation: {...options.mutation, mutationKey}}
      : {mutation: { mutationKey, }, request: undefined};




      const mutationFn: MutationFunction<Awaited<ReturnType<typeof editIssue>>, EditIssueMutationVariables> = (props) => {
          const {owner,repo,number,data} = props ?? {};

          return  editIssue(owner,repo,number,data,requestOptions)
        }






  return  { mutationFn, ...mutationOptions }}

    export type EditIssueMutationResult = NonNullable<Awaited<ReturnType<typeof editIssue>>>
    export type EditIssueMutationBody = EditItemRequest
    export type EditIssueMutationError = ErrorType<ErrorBody>
    export type EditIssueMutationVariables = {owner: string;repo: string;number: number;data: EditItemRequest}

    /**
 * Scope: write. Each change is recorded as its own event; event_id is the last one.
 * @summary Edit an issue
 */
export const useEditIssue = <TError = ErrorType<ErrorBody>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof editIssue>>, TError,EditIssueMutationVariables, TContext>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient): UseMutationResult<
        Awaited<ReturnType<typeof editIssue>>,
        TError,
        EditIssueMutationVariables,
        TContext
      > => {
      return useMutation(getEditIssueMutationOptions(options), queryClient);
    }

export const getReleaseClaimUrl = (owner: string,
    repo: string,
    number: number,
    params?: ReleaseClaimParams,) => {
  const normalizedParams = new URLSearchParams();

  Object.entries(params || {}).forEach(([key, value]) => {

    if (value !== undefined) {
      normalizedParams.append(key, value === null ? 'null' : String(value))
    }
  });

  const stringifiedParams = normalizedParams.toString();

  return stringifiedParams.length > 0 ? `/api/repos/${encodeURIComponent(String(owner))}/${encodeURIComponent(String(repo))}/issues/${encodeURIComponent(String(number))}/claim?${stringifiedParams}` : `/api/repos/${encodeURIComponent(String(owner))}/${encodeURIComponent(String(repo))}/issues/${encodeURIComponent(String(number))}/claim`
}

/**
 * Scope: write. Another machine's claim needs force. With a reason, the issue shows that the work couldn't start, and issue.start_failed is recorded instead of issue.released.
 * @summary Release a claim
 */
export const releaseClaim = async (owner: string,
    repo: string,
    number: number,
    params?: ReleaseClaimParams, options?: Parameters<typeof orvalFetch>[1]): Promise<ItemWrite> => {

  return orvalFetch<ItemWrite>(getReleaseClaimUrl(owner,repo,number,params),
  {
    ...options,
    method: 'DELETE'


  }
);}





export const getReleaseClaimMutationKey = () => ['releaseClaim'] as const;

export const getReleaseClaimMutationOptions = <TError = ErrorType<ErrorBody>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof releaseClaim>>, TError,ReleaseClaimMutationVariables, TContext>, request?: SecondParameter<typeof orvalFetch>}
): UseMutationOptions<Awaited<ReturnType<typeof releaseClaim>>, TError,ReleaseClaimMutationVariables, TContext> => {

const mutationKey = getReleaseClaimMutationKey();
const {mutation: mutationOptions, request: requestOptions} = options ?
      options.mutation && 'mutationKey' in options.mutation && options.mutation.mutationKey ?
      options
      : {...options, mutation: {...options.mutation, mutationKey}}
      : {mutation: { mutationKey, }, request: undefined};




      const mutationFn: MutationFunction<Awaited<ReturnType<typeof releaseClaim>>, ReleaseClaimMutationVariables> = (props) => {
          const {owner,repo,number,params} = props ?? {};

          return  releaseClaim(owner,repo,number,params,requestOptions)
        }






  return  { mutationFn, ...mutationOptions }}

    export type ReleaseClaimMutationResult = NonNullable<Awaited<ReturnType<typeof releaseClaim>>>

    export type ReleaseClaimMutationError = ErrorType<ErrorBody>
    export type ReleaseClaimMutationVariables = {owner: string;repo: string;number: number;params?: ReleaseClaimParams}

    /**
 * Scope: write. Another machine's claim needs force. With a reason, the issue shows that the work couldn't start, and issue.start_failed is recorded instead of issue.released.
 * @summary Release a claim
 */
export const useReleaseClaim = <TError = ErrorType<ErrorBody>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof releaseClaim>>, TError,ReleaseClaimMutationVariables, TContext>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient): UseMutationResult<
        Awaited<ReturnType<typeof releaseClaim>>,
        TError,
        ReleaseClaimMutationVariables,
        TContext
      > => {
      return useMutation(getReleaseClaimMutationOptions(options), queryClient);
    }

export const getRenewClaimUrl = (owner: string,
    repo: string,
    number: number,) => {




  return `/api/repos/${encodeURIComponent(String(owner))}/${encodeURIComponent(String(repo))}/issues/${encodeURIComponent(String(number))}/claim`
}

/**
 * Scope: write. Only for the login and machine that hold it, also once it's stale. Records an event only when the state or note changes.
 * @summary Renew a claim, or change its state or note
 */
export const renewClaim = async (owner: string,
    repo: string,
    number: number,
    renewClaimRequest: RenewClaimRequest, options?: Parameters<typeof orvalFetch>[1]): Promise<ItemWrite> => {

    const getHeaders = (h?: NonNullable<RequestInit['headers']>): Record<string, string | readonly string[]> => {
    if (!h) return {};
    if (h instanceof Headers) return Object.fromEntries(h.entries());
    if (Symbol.iterator in h) {
      return Object.fromEntries(
        Array.from(h as Iterable<Iterable<string>>, (entry) => Array.from(entry) as [string, string]),
      );
    }
    const headers: Record<string, string | readonly string[]> = {};
    for (const [name, value] of Object.entries<string | readonly string[] | undefined>(h)) {
      if (value !== undefined) headers[name] = value;
    }
    return headers;
  };
return orvalFetch<ItemWrite>(getRenewClaimUrl(owner,repo,number),
  {
    ...options,
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', ...getHeaders(options?.headers) },
    body: JSON.stringify(renewClaimRequest)
  }
);}





export const getRenewClaimMutationKey = () => ['renewClaim'] as const;

export const getRenewClaimMutationOptions = <TError = ErrorType<ErrorBody>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof renewClaim>>, TError,RenewClaimMutationVariables, TContext>, request?: SecondParameter<typeof orvalFetch>}
): UseMutationOptions<Awaited<ReturnType<typeof renewClaim>>, TError,RenewClaimMutationVariables, TContext> => {

const mutationKey = getRenewClaimMutationKey();
const {mutation: mutationOptions, request: requestOptions} = options ?
      options.mutation && 'mutationKey' in options.mutation && options.mutation.mutationKey ?
      options
      : {...options, mutation: {...options.mutation, mutationKey}}
      : {mutation: { mutationKey, }, request: undefined};




      const mutationFn: MutationFunction<Awaited<ReturnType<typeof renewClaim>>, RenewClaimMutationVariables> = (props) => {
          const {owner,repo,number,data} = props ?? {};

          return  renewClaim(owner,repo,number,data,requestOptions)
        }






  return  { mutationFn, ...mutationOptions }}

    export type RenewClaimMutationResult = NonNullable<Awaited<ReturnType<typeof renewClaim>>>
    export type RenewClaimMutationBody = RenewClaimRequest
    export type RenewClaimMutationError = ErrorType<ErrorBody>
    export type RenewClaimMutationVariables = {owner: string;repo: string;number: number;data: RenewClaimRequest}

    /**
 * Scope: write. Only for the login and machine that hold it, also once it's stale. Records an event only when the state or note changes.
 * @summary Renew a claim, or change its state or note
 */
export const useRenewClaim = <TError = ErrorType<ErrorBody>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof renewClaim>>, TError,RenewClaimMutationVariables, TContext>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient): UseMutationResult<
        Awaited<ReturnType<typeof renewClaim>>,
        TError,
        RenewClaimMutationVariables,
        TContext
      > => {
      return useMutation(getRenewClaimMutationOptions(options), queryClient);
    }

export const getClaimIssueUrl = (owner: string,
    repo: string,
    number: number,) => {




  return `/api/repos/${encodeURIComponent(String(owner))}/${encodeURIComponent(String(repo))}/issues/${encodeURIComponent(String(number))}/claim`
}

/**
 * Scope: write. Returns 409 while anyone holds a claim that isn't stale, the caller included. A claim that isn't renewed within its ttl becomes stale. Closing the issue releases it. With start, also returns 409 unless that start request is waiting and is for the caller's machine.
 * @summary Claim an open issue to work on it
 */
export const claimIssue = async (owner: string,
    repo: string,
    number: number,
    claimRequest: ClaimRequest, options?: Parameters<typeof orvalFetch>[1]): Promise<ItemWrite> => {

    const getHeaders = (h?: NonNullable<RequestInit['headers']>): Record<string, string | readonly string[]> => {
    if (!h) return {};
    if (h instanceof Headers) return Object.fromEntries(h.entries());
    if (Symbol.iterator in h) {
      return Object.fromEntries(
        Array.from(h as Iterable<Iterable<string>>, (entry) => Array.from(entry) as [string, string]),
      );
    }
    const headers: Record<string, string | readonly string[]> = {};
    for (const [name, value] of Object.entries<string | readonly string[] | undefined>(h)) {
      if (value !== undefined) headers[name] = value;
    }
    return headers;
  };
return orvalFetch<ItemWrite>(getClaimIssueUrl(owner,repo,number),
  {
    ...options,
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...getHeaders(options?.headers) },
    body: JSON.stringify(claimRequest)
  }
);}





export const getClaimIssueMutationKey = () => ['claimIssue'] as const;

export const getClaimIssueMutationOptions = <TError = ErrorType<ErrorBody>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof claimIssue>>, TError,ClaimIssueMutationVariables, TContext>, request?: SecondParameter<typeof orvalFetch>}
): UseMutationOptions<Awaited<ReturnType<typeof claimIssue>>, TError,ClaimIssueMutationVariables, TContext> => {

const mutationKey = getClaimIssueMutationKey();
const {mutation: mutationOptions, request: requestOptions} = options ?
      options.mutation && 'mutationKey' in options.mutation && options.mutation.mutationKey ?
      options
      : {...options, mutation: {...options.mutation, mutationKey}}
      : {mutation: { mutationKey, }, request: undefined};




      const mutationFn: MutationFunction<Awaited<ReturnType<typeof claimIssue>>, ClaimIssueMutationVariables> = (props) => {
          const {owner,repo,number,data} = props ?? {};

          return  claimIssue(owner,repo,number,data,requestOptions)
        }






  return  { mutationFn, ...mutationOptions }}

    export type ClaimIssueMutationResult = NonNullable<Awaited<ReturnType<typeof claimIssue>>>
    export type ClaimIssueMutationBody = ClaimRequest
    export type ClaimIssueMutationError = ErrorType<ErrorBody>
    export type ClaimIssueMutationVariables = {owner: string;repo: string;number: number;data: ClaimRequest}

    /**
 * Scope: write. Returns 409 while anyone holds a claim that isn't stale, the caller included. A claim that isn't renewed within its ttl becomes stale. Closing the issue releases it. With start, also returns 409 unless that start request is waiting and is for the caller's machine.
 * @summary Claim an open issue to work on it
 */
export const useClaimIssue = <TError = ErrorType<ErrorBody>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof claimIssue>>, TError,ClaimIssueMutationVariables, TContext>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient): UseMutationResult<
        Awaited<ReturnType<typeof claimIssue>>,
        TError,
        ClaimIssueMutationVariables,
        TContext
      > => {
      return useMutation(getClaimIssueMutationOptions(options), queryClient);
    }

export const getCommentIssueUrl = (owner: string,
    repo: string,
    number: number,) => {




  return `/api/repos/${encodeURIComponent(String(owner))}/${encodeURIComponent(String(repo))}/issues/${encodeURIComponent(String(number))}/comments`
}

/**
 * Scope: write.
 * @summary Comment on an issue
 */
export const commentIssue = async (owner: string,
    repo: string,
    number: number,
    commentRequest: CommentRequest, options?: Parameters<typeof orvalFetch>[1]): Promise<CommentWrite> => {

    const getHeaders = (h?: NonNullable<RequestInit['headers']>): Record<string, string | readonly string[]> => {
    if (!h) return {};
    if (h instanceof Headers) return Object.fromEntries(h.entries());
    if (Symbol.iterator in h) {
      return Object.fromEntries(
        Array.from(h as Iterable<Iterable<string>>, (entry) => Array.from(entry) as [string, string]),
      );
    }
    const headers: Record<string, string | readonly string[]> = {};
    for (const [name, value] of Object.entries<string | readonly string[] | undefined>(h)) {
      if (value !== undefined) headers[name] = value;
    }
    return headers;
  };
return orvalFetch<CommentWrite>(getCommentIssueUrl(owner,repo,number),
  {
    ...options,
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...getHeaders(options?.headers) },
    body: JSON.stringify(commentRequest)
  }
);}





export const getCommentIssueMutationKey = () => ['commentIssue'] as const;

export const getCommentIssueMutationOptions = <TError = ErrorType<ErrorBody>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof commentIssue>>, TError,CommentIssueMutationVariables, TContext>, request?: SecondParameter<typeof orvalFetch>}
): UseMutationOptions<Awaited<ReturnType<typeof commentIssue>>, TError,CommentIssueMutationVariables, TContext> => {

const mutationKey = getCommentIssueMutationKey();
const {mutation: mutationOptions, request: requestOptions} = options ?
      options.mutation && 'mutationKey' in options.mutation && options.mutation.mutationKey ?
      options
      : {...options, mutation: {...options.mutation, mutationKey}}
      : {mutation: { mutationKey, }, request: undefined};




      const mutationFn: MutationFunction<Awaited<ReturnType<typeof commentIssue>>, CommentIssueMutationVariables> = (props) => {
          const {owner,repo,number,data} = props ?? {};

          return  commentIssue(owner,repo,number,data,requestOptions)
        }






  return  { mutationFn, ...mutationOptions }}

    export type CommentIssueMutationResult = NonNullable<Awaited<ReturnType<typeof commentIssue>>>
    export type CommentIssueMutationBody = CommentRequest
    export type CommentIssueMutationError = ErrorType<ErrorBody>
    export type CommentIssueMutationVariables = {owner: string;repo: string;number: number;data: CommentRequest}

    /**
 * Scope: write.
 * @summary Comment on an issue
 */
export const useCommentIssue = <TError = ErrorType<ErrorBody>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof commentIssue>>, TError,CommentIssueMutationVariables, TContext>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient): UseMutationResult<
        Awaited<ReturnType<typeof commentIssue>>,
        TError,
        CommentIssueMutationVariables,
        TContext
      > => {
      return useMutation(getCommentIssueMutationOptions(options), queryClient);
    }

export const getSendMessageUrl = (owner: string,
    repo: string,
    number: number,) => {




  return `/api/repos/${encodeURIComponent(String(owner))}/${encodeURIComponent(String(repo))}/issues/${encodeURIComponent(String(number))}/message`
}

/**
 * Scope: write, with the signature of one of the caller's passkeys. The chat's machine delivers it; after 10 minutes it expires.
 * @summary Send a message to the chat that works on an issue, or stop it
 */
export const sendMessage = async (owner: string,
    repo: string,
    number: number,
    signedRequest: SignedRequest, options?: Parameters<typeof orvalFetch>[1]): Promise<ItemWrite> => {

    const getHeaders = (h?: NonNullable<RequestInit['headers']>): Record<string, string | readonly string[]> => {
    if (!h) return {};
    if (h instanceof Headers) return Object.fromEntries(h.entries());
    if (Symbol.iterator in h) {
      return Object.fromEntries(
        Array.from(h as Iterable<Iterable<string>>, (entry) => Array.from(entry) as [string, string]),
      );
    }
    const headers: Record<string, string | readonly string[]> = {};
    for (const [name, value] of Object.entries<string | readonly string[] | undefined>(h)) {
      if (value !== undefined) headers[name] = value;
    }
    return headers;
  };
return orvalFetch<ItemWrite>(getSendMessageUrl(owner,repo,number),
  {
    ...options,
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...getHeaders(options?.headers) },
    body: JSON.stringify(signedRequest)
  }
);}





export const getSendMessageMutationKey = () => ['sendMessage'] as const;

export const getSendMessageMutationOptions = <TError = ErrorType<ErrorBody>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof sendMessage>>, TError,SendMessageMutationVariables, TContext>, request?: SecondParameter<typeof orvalFetch>}
): UseMutationOptions<Awaited<ReturnType<typeof sendMessage>>, TError,SendMessageMutationVariables, TContext> => {

const mutationKey = getSendMessageMutationKey();
const {mutation: mutationOptions, request: requestOptions} = options ?
      options.mutation && 'mutationKey' in options.mutation && options.mutation.mutationKey ?
      options
      : {...options, mutation: {...options.mutation, mutationKey}}
      : {mutation: { mutationKey, }, request: undefined};




      const mutationFn: MutationFunction<Awaited<ReturnType<typeof sendMessage>>, SendMessageMutationVariables> = (props) => {
          const {owner,repo,number,data} = props ?? {};

          return  sendMessage(owner,repo,number,data,requestOptions)
        }






  return  { mutationFn, ...mutationOptions }}

    export type SendMessageMutationResult = NonNullable<Awaited<ReturnType<typeof sendMessage>>>
    export type SendMessageMutationBody = SignedRequest
    export type SendMessageMutationError = ErrorType<ErrorBody>
    export type SendMessageMutationVariables = {owner: string;repo: string;number: number;data: SignedRequest}

    /**
 * Scope: write, with the signature of one of the caller's passkeys. The chat's machine delivers it; after 10 minutes it expires.
 * @summary Send a message to the chat that works on an issue, or stop it
 */
export const useSendMessage = <TError = ErrorType<ErrorBody>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof sendMessage>>, TError,SendMessageMutationVariables, TContext>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient): UseMutationResult<
        Awaited<ReturnType<typeof sendMessage>>,
        TError,
        SendMessageMutationVariables,
        TContext
      > => {
      return useMutation(getSendMessageMutationOptions(options), queryClient);
    }

export const getAnswerMessageUrl = (owner: string,
    repo: string,
    number: number,) => {




  return `/api/repos/${encodeURIComponent(String(owner))}/${encodeURIComponent(String(repo))}/issues/${encodeURIComponent(String(number))}/message`
}

/**
 * Scope: write, from the chat's machine. A message can be taken once, and is sent from then on. With reason, a taken message is marked as failed.
 * @summary Take a waiting message to deliver it, or say why it failed
 */
export const answerMessage = async (owner: string,
    repo: string,
    number: number,
    answerMessageRequest: AnswerMessageRequest, options?: Parameters<typeof orvalFetch>[1]): Promise<ItemWrite> => {

    const getHeaders = (h?: NonNullable<RequestInit['headers']>): Record<string, string | readonly string[]> => {
    if (!h) return {};
    if (h instanceof Headers) return Object.fromEntries(h.entries());
    if (Symbol.iterator in h) {
      return Object.fromEntries(
        Array.from(h as Iterable<Iterable<string>>, (entry) => Array.from(entry) as [string, string]),
      );
    }
    const headers: Record<string, string | readonly string[]> = {};
    for (const [name, value] of Object.entries<string | readonly string[] | undefined>(h)) {
      if (value !== undefined) headers[name] = value;
    }
    return headers;
  };
return orvalFetch<ItemWrite>(getAnswerMessageUrl(owner,repo,number),
  {
    ...options,
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', ...getHeaders(options?.headers) },
    body: JSON.stringify(answerMessageRequest)
  }
);}





export const getAnswerMessageMutationKey = () => ['answerMessage'] as const;

export const getAnswerMessageMutationOptions = <TError = ErrorType<ErrorBody>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof answerMessage>>, TError,AnswerMessageMutationVariables, TContext>, request?: SecondParameter<typeof orvalFetch>}
): UseMutationOptions<Awaited<ReturnType<typeof answerMessage>>, TError,AnswerMessageMutationVariables, TContext> => {

const mutationKey = getAnswerMessageMutationKey();
const {mutation: mutationOptions, request: requestOptions} = options ?
      options.mutation && 'mutationKey' in options.mutation && options.mutation.mutationKey ?
      options
      : {...options, mutation: {...options.mutation, mutationKey}}
      : {mutation: { mutationKey, }, request: undefined};




      const mutationFn: MutationFunction<Awaited<ReturnType<typeof answerMessage>>, AnswerMessageMutationVariables> = (props) => {
          const {owner,repo,number,data} = props ?? {};

          return  answerMessage(owner,repo,number,data,requestOptions)
        }






  return  { mutationFn, ...mutationOptions }}

    export type AnswerMessageMutationResult = NonNullable<Awaited<ReturnType<typeof answerMessage>>>
    export type AnswerMessageMutationBody = AnswerMessageRequest
    export type AnswerMessageMutationError = ErrorType<ErrorBody>
    export type AnswerMessageMutationVariables = {owner: string;repo: string;number: number;data: AnswerMessageRequest}

    /**
 * Scope: write, from the chat's machine. A message can be taken once, and is sent from then on. With reason, a taken message is marked as failed.
 * @summary Take a waiting message to deliver it, or say why it failed
 */
export const useAnswerMessage = <TError = ErrorType<ErrorBody>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof answerMessage>>, TError,AnswerMessageMutationVariables, TContext>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient): UseMutationResult<
        Awaited<ReturnType<typeof answerMessage>>,
        TError,
        AnswerMessageMutationVariables,
        TContext
      > => {
      return useMutation(getAnswerMessageMutationOptions(options), queryClient);
    }

export const getChallengeMessageUrl = (owner: string,
    repo: string,
    number: number,) => {




  return `/api/repos/${encodeURIComponent(String(owner))}/${encodeURIComponent(String(repo))}/issues/${encodeURIComponent(String(number))}/message/challenge`
}

/**
 * Scope: write. Returns the options for navigator.credentials.get. The signature is good once, within 5 minutes, for this message. Returns 409 when that chat doesn't hold the issue's claim, or another message is waiting, which stop replaces.
 * @summary Ask for the signature that a message to an issue's chat needs
 */
export const challengeMessage = async (owner: string,
    repo: string,
    number: number,
    messageTerms: MessageTerms, options?: Parameters<typeof orvalFetch>[1]): Promise<PasskeyOptions> => {

    const getHeaders = (h?: NonNullable<RequestInit['headers']>): Record<string, string | readonly string[]> => {
    if (!h) return {};
    if (h instanceof Headers) return Object.fromEntries(h.entries());
    if (Symbol.iterator in h) {
      return Object.fromEntries(
        Array.from(h as Iterable<Iterable<string>>, (entry) => Array.from(entry) as [string, string]),
      );
    }
    const headers: Record<string, string | readonly string[]> = {};
    for (const [name, value] of Object.entries<string | readonly string[] | undefined>(h)) {
      if (value !== undefined) headers[name] = value;
    }
    return headers;
  };
return orvalFetch<PasskeyOptions>(getChallengeMessageUrl(owner,repo,number),
  {
    ...options,
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...getHeaders(options?.headers) },
    body: JSON.stringify(messageTerms)
  }
);}





export const getChallengeMessageMutationKey = () => ['challengeMessage'] as const;

export const getChallengeMessageMutationOptions = <TError = ErrorType<ErrorBody>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof challengeMessage>>, TError,ChallengeMessageMutationVariables, TContext>, request?: SecondParameter<typeof orvalFetch>}
): UseMutationOptions<Awaited<ReturnType<typeof challengeMessage>>, TError,ChallengeMessageMutationVariables, TContext> => {

const mutationKey = getChallengeMessageMutationKey();
const {mutation: mutationOptions, request: requestOptions} = options ?
      options.mutation && 'mutationKey' in options.mutation && options.mutation.mutationKey ?
      options
      : {...options, mutation: {...options.mutation, mutationKey}}
      : {mutation: { mutationKey, }, request: undefined};




      const mutationFn: MutationFunction<Awaited<ReturnType<typeof challengeMessage>>, ChallengeMessageMutationVariables> = (props) => {
          const {owner,repo,number,data} = props ?? {};

          return  challengeMessage(owner,repo,number,data,requestOptions)
        }






  return  { mutationFn, ...mutationOptions }}

    export type ChallengeMessageMutationResult = NonNullable<Awaited<ReturnType<typeof challengeMessage>>>
    export type ChallengeMessageMutationBody = MessageTerms
    export type ChallengeMessageMutationError = ErrorType<ErrorBody>
    export type ChallengeMessageMutationVariables = {owner: string;repo: string;number: number;data: MessageTerms}

    /**
 * Scope: write. Returns the options for navigator.credentials.get. The signature is good once, within 5 minutes, for this message. Returns 409 when that chat doesn't hold the issue's claim, or another message is waiting, which stop replaces.
 * @summary Ask for the signature that a message to an issue's chat needs
 */
export const useChallengeMessage = <TError = ErrorType<ErrorBody>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof challengeMessage>>, TError,ChallengeMessageMutationVariables, TContext>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient): UseMutationResult<
        Awaited<ReturnType<typeof challengeMessage>>,
        TError,
        ChallengeMessageMutationVariables,
        TContext
      > => {
      return useMutation(getChallengeMessageMutationOptions(options), queryClient);
    }

export const getStartIssueUrl = (owner: string,
    repo: string,
    number: number,) => {




  return `/api/repos/${encodeURIComponent(String(owner))}/${encodeURIComponent(String(repo))}/issues/${encodeURIComponent(String(number))}/start`
}

/**
 * Scope: write, with the signature of one of the caller's passkeys. The request expires after 10 minutes, and is cancelled when the issue is closed or its title, text or assignees change.
 * @summary Ask the assigned machine to start an issue
 */
export const startIssue = async (owner: string,
    repo: string,
    number: number,
    signedRequest: SignedRequest, options?: Parameters<typeof orvalFetch>[1]): Promise<ItemWrite> => {

    const getHeaders = (h?: NonNullable<RequestInit['headers']>): Record<string, string | readonly string[]> => {
    if (!h) return {};
    if (h instanceof Headers) return Object.fromEntries(h.entries());
    if (Symbol.iterator in h) {
      return Object.fromEntries(
        Array.from(h as Iterable<Iterable<string>>, (entry) => Array.from(entry) as [string, string]),
      );
    }
    const headers: Record<string, string | readonly string[]> = {};
    for (const [name, value] of Object.entries<string | readonly string[] | undefined>(h)) {
      if (value !== undefined) headers[name] = value;
    }
    return headers;
  };
return orvalFetch<ItemWrite>(getStartIssueUrl(owner,repo,number),
  {
    ...options,
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...getHeaders(options?.headers) },
    body: JSON.stringify(signedRequest)
  }
);}





export const getStartIssueMutationKey = () => ['startIssue'] as const;

export const getStartIssueMutationOptions = <TError = ErrorType<ErrorBody>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof startIssue>>, TError,StartIssueMutationVariables, TContext>, request?: SecondParameter<typeof orvalFetch>}
): UseMutationOptions<Awaited<ReturnType<typeof startIssue>>, TError,StartIssueMutationVariables, TContext> => {

const mutationKey = getStartIssueMutationKey();
const {mutation: mutationOptions, request: requestOptions} = options ?
      options.mutation && 'mutationKey' in options.mutation && options.mutation.mutationKey ?
      options
      : {...options, mutation: {...options.mutation, mutationKey}}
      : {mutation: { mutationKey, }, request: undefined};




      const mutationFn: MutationFunction<Awaited<ReturnType<typeof startIssue>>, StartIssueMutationVariables> = (props) => {
          const {owner,repo,number,data} = props ?? {};

          return  startIssue(owner,repo,number,data,requestOptions)
        }






  return  { mutationFn, ...mutationOptions }}

    export type StartIssueMutationResult = NonNullable<Awaited<ReturnType<typeof startIssue>>>
    export type StartIssueMutationBody = SignedRequest
    export type StartIssueMutationError = ErrorType<ErrorBody>
    export type StartIssueMutationVariables = {owner: string;repo: string;number: number;data: SignedRequest}

    /**
 * Scope: write, with the signature of one of the caller's passkeys. The request expires after 10 minutes, and is cancelled when the issue is closed or its title, text or assignees change.
 * @summary Ask the assigned machine to start an issue
 */
export const useStartIssue = <TError = ErrorType<ErrorBody>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof startIssue>>, TError,StartIssueMutationVariables, TContext>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient): UseMutationResult<
        Awaited<ReturnType<typeof startIssue>>,
        TError,
        StartIssueMutationVariables,
        TContext
      > => {
      return useMutation(getStartIssueMutationOptions(options), queryClient);
    }

export const getChallengeStartUrl = (owner: string,
    repo: string,
    number: number,) => {




  return `/api/repos/${encodeURIComponent(String(owner))}/${encodeURIComponent(String(repo))}/issues/${encodeURIComponent(String(number))}/start/challenge`
}

/**
 * Scope: write. Returns the options for navigator.credentials.get. The signature is good once, within 5 minutes, for this issue, machine, title and text. Returns 409 when the issue is closed, has a claim that isn't stale, isn't assigned to exactly one machine or changed after it was read.
 * @summary Ask for the signature that starting an issue needs
 */
export const challengeStart = async (owner: string,
    repo: string,
    number: number,
    startTerms: StartTerms, options?: Parameters<typeof orvalFetch>[1]): Promise<PasskeyOptions> => {

    const getHeaders = (h?: NonNullable<RequestInit['headers']>): Record<string, string | readonly string[]> => {
    if (!h) return {};
    if (h instanceof Headers) return Object.fromEntries(h.entries());
    if (Symbol.iterator in h) {
      return Object.fromEntries(
        Array.from(h as Iterable<Iterable<string>>, (entry) => Array.from(entry) as [string, string]),
      );
    }
    const headers: Record<string, string | readonly string[]> = {};
    for (const [name, value] of Object.entries<string | readonly string[] | undefined>(h)) {
      if (value !== undefined) headers[name] = value;
    }
    return headers;
  };
return orvalFetch<PasskeyOptions>(getChallengeStartUrl(owner,repo,number),
  {
    ...options,
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...getHeaders(options?.headers) },
    body: JSON.stringify(startTerms)
  }
);}





export const getChallengeStartMutationKey = () => ['challengeStart'] as const;

export const getChallengeStartMutationOptions = <TError = ErrorType<ErrorBody>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof challengeStart>>, TError,ChallengeStartMutationVariables, TContext>, request?: SecondParameter<typeof orvalFetch>}
): UseMutationOptions<Awaited<ReturnType<typeof challengeStart>>, TError,ChallengeStartMutationVariables, TContext> => {

const mutationKey = getChallengeStartMutationKey();
const {mutation: mutationOptions, request: requestOptions} = options ?
      options.mutation && 'mutationKey' in options.mutation && options.mutation.mutationKey ?
      options
      : {...options, mutation: {...options.mutation, mutationKey}}
      : {mutation: { mutationKey, }, request: undefined};




      const mutationFn: MutationFunction<Awaited<ReturnType<typeof challengeStart>>, ChallengeStartMutationVariables> = (props) => {
          const {owner,repo,number,data} = props ?? {};

          return  challengeStart(owner,repo,number,data,requestOptions)
        }






  return  { mutationFn, ...mutationOptions }}

    export type ChallengeStartMutationResult = NonNullable<Awaited<ReturnType<typeof challengeStart>>>
    export type ChallengeStartMutationBody = StartTerms
    export type ChallengeStartMutationError = ErrorType<ErrorBody>
    export type ChallengeStartMutationVariables = {owner: string;repo: string;number: number;data: StartTerms}

    /**
 * Scope: write. Returns the options for navigator.credentials.get. The signature is good once, within 5 minutes, for this issue, machine, title and text. Returns 409 when the issue is closed, has a claim that isn't stale, isn't assigned to exactly one machine or changed after it was read.
 * @summary Ask for the signature that starting an issue needs
 */
export const useChallengeStart = <TError = ErrorType<ErrorBody>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof challengeStart>>, TError,ChallengeStartMutationVariables, TContext>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient): UseMutationResult<
        Awaited<ReturnType<typeof challengeStart>>,
        TError,
        ChallengeStartMutationVariables,
        TContext
      > => {
      return useMutation(getChallengeStartMutationOptions(options), queryClient);
    }

export const getGetIssueWorkspaceUrl = (owner: string,
    repo: string,
    number: number,) => {




  return `/api/repos/${encodeURIComponent(String(owner))}/${encodeURIComponent(String(repo))}/issues/${encodeURIComponent(String(number))}/view`
}

/**
 * Scope: read.
 * @summary Read an issue with rendered discussion and permissions
 */
export const getIssueWorkspace = async (owner: string,
    repo: string,
    number: number, options?: Parameters<typeof orvalFetch>[1]): Promise<ItemWorkspace> => {

  return orvalFetch<ItemWorkspace>(getGetIssueWorkspaceUrl(owner,repo,number),
  {
    ...options,
    method: 'GET'


  }
);}





export const getGetIssueWorkspaceQueryKey = (owner: string,
    repo: string,
    number: number,) => {
    return [
    `/api/repos/${owner}/${repo}/issues/${number}/view`
    ] as const;
    }


export const getGetIssueWorkspaceQueryOptions = <TData = Awaited<ReturnType<typeof getIssueWorkspace>>, TError = ErrorType<ErrorBody>>(owner: string,
    repo: string,
    number: number, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof getIssueWorkspace>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
) => {

const {query: queryOptions, request: requestOptions} = options ?? {};

  const queryKey =  queryOptions?.queryKey ?? getGetIssueWorkspaceQueryKey(owner,repo,number);



    const queryFn: QueryFunction<Awaited<ReturnType<typeof getIssueWorkspace>>> = ({ signal }) => getIssueWorkspace(owner,repo,number, { signal, ...requestOptions });





   return  { queryKey, queryFn, enabled: owner !== null && owner !== undefined && repo !== null && repo !== undefined && number !== null && number !== undefined, ...queryOptions} as UseQueryOptions<Awaited<ReturnType<typeof getIssueWorkspace>>, TError, TData> & { queryKey: DataTag<QueryKey, TData, TError> }
}

export type GetIssueWorkspaceQueryResult = NonNullable<Awaited<ReturnType<typeof getIssueWorkspace>>>
export type GetIssueWorkspaceQueryError = ErrorType<ErrorBody>


/**
 * Scope: read.
 * @summary Read an issue with rendered discussion and permissions
 */
export function useGetIssueWorkspace<TData = Awaited<ReturnType<typeof getIssueWorkspace>>, TError = ErrorType<ErrorBody>>(
 owner: string,
    repo: string,
    number: number, options: { query:Partial<UseQueryOptions<Awaited<ReturnType<typeof getIssueWorkspace>>, TError, TData>> & Pick<
        DefinedInitialDataOptions<
          Awaited<ReturnType<typeof getIssueWorkspace>>,
          TError,
          Awaited<ReturnType<typeof getIssueWorkspace>>
        > , 'initialData'
      >, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  DefinedUseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: read.
 * @summary Read an issue with rendered discussion and permissions
 */
export function useGetIssueWorkspace<TData = Awaited<ReturnType<typeof getIssueWorkspace>>, TError = ErrorType<ErrorBody>>(
 owner: string,
    repo: string,
    number: number, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof getIssueWorkspace>>, TError, TData>> & Pick<
        UndefinedInitialDataOptions<
          Awaited<ReturnType<typeof getIssueWorkspace>>,
          TError,
          Awaited<ReturnType<typeof getIssueWorkspace>>
        > , 'initialData'
      >, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: read.
 * @summary Read an issue with rendered discussion and permissions
 */
export function useGetIssueWorkspace<TData = Awaited<ReturnType<typeof getIssueWorkspace>>, TError = ErrorType<ErrorBody>>(
 owner: string,
    repo: string,
    number: number, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof getIssueWorkspace>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: read.
 * @summary Read an issue with rendered discussion and permissions
 */
export function useGetIssueWorkspace<TData = Awaited<ReturnType<typeof getIssueWorkspace>>, TError = ErrorType<ErrorBody>>(
 owner: string,
    repo: string,
    number: number, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof getIssueWorkspace>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
 ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> } {

  const queryOptions = getGetIssueWorkspaceQueryOptions(owner,repo,number,options)

  const query = useQuery(queryOptions, queryClient) as  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> };

  return withQueryKey(query, queryOptions.queryKey);
}







export const getListLabelsUrl = (owner: string,
    repo: string,) => {




  return `/api/repos/${encodeURIComponent(String(owner))}/${encodeURIComponent(String(repo))}/labels`
}

/**
 * Scope: read.
 * @summary List labels
 */
export const listLabels = async (owner: string,
    repo: string, options?: Parameters<typeof orvalFetch>[1]): Promise<Label[]> => {

  return orvalFetch<Label[]>(getListLabelsUrl(owner,repo),
  {
    ...options,
    method: 'GET'


  }
);}





export const getListLabelsQueryKey = (owner: string,
    repo: string,) => {
    return [
    `/api/repos/${owner}/${repo}/labels`
    ] as const;
    }


export const getListLabelsQueryOptions = <TData = Awaited<ReturnType<typeof listLabels>>, TError = ErrorType<ErrorBody>>(owner: string,
    repo: string, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof listLabels>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
) => {

const {query: queryOptions, request: requestOptions} = options ?? {};

  const queryKey =  queryOptions?.queryKey ?? getListLabelsQueryKey(owner,repo);



    const queryFn: QueryFunction<Awaited<ReturnType<typeof listLabels>>> = ({ signal }) => listLabels(owner,repo, { signal, ...requestOptions });





   return  { queryKey, queryFn, enabled: owner !== null && owner !== undefined && repo !== null && repo !== undefined, ...queryOptions} as UseQueryOptions<Awaited<ReturnType<typeof listLabels>>, TError, TData> & { queryKey: DataTag<QueryKey, TData, TError> }
}

export type ListLabelsQueryResult = NonNullable<Awaited<ReturnType<typeof listLabels>>>
export type ListLabelsQueryError = ErrorType<ErrorBody>


/**
 * Scope: read.
 * @summary List labels
 */
export function useListLabels<TData = Awaited<ReturnType<typeof listLabels>>, TError = ErrorType<ErrorBody>>(
 owner: string,
    repo: string, options: { query:Partial<UseQueryOptions<Awaited<ReturnType<typeof listLabels>>, TError, TData>> & Pick<
        DefinedInitialDataOptions<
          Awaited<ReturnType<typeof listLabels>>,
          TError,
          Awaited<ReturnType<typeof listLabels>>
        > , 'initialData'
      >, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  DefinedUseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: read.
 * @summary List labels
 */
export function useListLabels<TData = Awaited<ReturnType<typeof listLabels>>, TError = ErrorType<ErrorBody>>(
 owner: string,
    repo: string, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof listLabels>>, TError, TData>> & Pick<
        UndefinedInitialDataOptions<
          Awaited<ReturnType<typeof listLabels>>,
          TError,
          Awaited<ReturnType<typeof listLabels>>
        > , 'initialData'
      >, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: read.
 * @summary List labels
 */
export function useListLabels<TData = Awaited<ReturnType<typeof listLabels>>, TError = ErrorType<ErrorBody>>(
 owner: string,
    repo: string, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof listLabels>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: read.
 * @summary List labels
 */
export function useListLabels<TData = Awaited<ReturnType<typeof listLabels>>, TError = ErrorType<ErrorBody>>(
 owner: string,
    repo: string, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof listLabels>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
 ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> } {

  const queryOptions = getListLabelsQueryOptions(owner,repo,options)

  const query = useQuery(queryOptions, queryClient) as  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> };

  return withQueryKey(query, queryOptions.queryKey);
}







export const getCreateLabelUrl = (owner: string,
    repo: string,) => {




  return `/api/repos/${encodeURIComponent(String(owner))}/${encodeURIComponent(String(repo))}/labels`
}

/**
 * Scope: write.
 * @summary Create a label
 */
export const createLabel = async (owner: string,
    repo: string,
    createLabelRequest: CreateLabelRequest, options?: Parameters<typeof orvalFetch>[1]): Promise<LabelWrite> => {

    const getHeaders = (h?: NonNullable<RequestInit['headers']>): Record<string, string | readonly string[]> => {
    if (!h) return {};
    if (h instanceof Headers) return Object.fromEntries(h.entries());
    if (Symbol.iterator in h) {
      return Object.fromEntries(
        Array.from(h as Iterable<Iterable<string>>, (entry) => Array.from(entry) as [string, string]),
      );
    }
    const headers: Record<string, string | readonly string[]> = {};
    for (const [name, value] of Object.entries<string | readonly string[] | undefined>(h)) {
      if (value !== undefined) headers[name] = value;
    }
    return headers;
  };
return orvalFetch<LabelWrite>(getCreateLabelUrl(owner,repo),
  {
    ...options,
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...getHeaders(options?.headers) },
    body: JSON.stringify(createLabelRequest)
  }
);}





export const getCreateLabelMutationKey = () => ['createLabel'] as const;

export const getCreateLabelMutationOptions = <TError = ErrorType<ErrorBody>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof createLabel>>, TError,CreateLabelMutationVariables, TContext>, request?: SecondParameter<typeof orvalFetch>}
): UseMutationOptions<Awaited<ReturnType<typeof createLabel>>, TError,CreateLabelMutationVariables, TContext> => {

const mutationKey = getCreateLabelMutationKey();
const {mutation: mutationOptions, request: requestOptions} = options ?
      options.mutation && 'mutationKey' in options.mutation && options.mutation.mutationKey ?
      options
      : {...options, mutation: {...options.mutation, mutationKey}}
      : {mutation: { mutationKey, }, request: undefined};




      const mutationFn: MutationFunction<Awaited<ReturnType<typeof createLabel>>, CreateLabelMutationVariables> = (props) => {
          const {owner,repo,data} = props ?? {};

          return  createLabel(owner,repo,data,requestOptions)
        }






  return  { mutationFn, ...mutationOptions }}

    export type CreateLabelMutationResult = NonNullable<Awaited<ReturnType<typeof createLabel>>>
    export type CreateLabelMutationBody = CreateLabelRequest
    export type CreateLabelMutationError = ErrorType<ErrorBody>
    export type CreateLabelMutationVariables = {owner: string;repo: string;data: CreateLabelRequest}

    /**
 * Scope: write.
 * @summary Create a label
 */
export const useCreateLabel = <TError = ErrorType<ErrorBody>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof createLabel>>, TError,CreateLabelMutationVariables, TContext>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient): UseMutationResult<
        Awaited<ReturnType<typeof createLabel>>,
        TError,
        CreateLabelMutationVariables,
        TContext
      > => {
      return useMutation(getCreateLabelMutationOptions(options), queryClient);
    }

export const getDeleteLabelUrl = (owner: string,
    repo: string,
    label: string,) => {




  return `/api/repos/${encodeURIComponent(String(owner))}/${encodeURIComponent(String(repo))}/labels/${encodeURIComponent(String(label))}`
}

/**
 * Scope: write.
 * @summary Delete a label
 */
export const deleteLabel = async (owner: string,
    repo: string,
    label: string, options?: Parameters<typeof orvalFetch>[1]): Promise<DeletedWithEvent> => {

  return orvalFetch<DeletedWithEvent>(getDeleteLabelUrl(owner,repo,label),
  {
    ...options,
    method: 'DELETE'


  }
);}





export const getDeleteLabelMutationKey = () => ['deleteLabel'] as const;

export const getDeleteLabelMutationOptions = <TError = ErrorType<ErrorBody>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof deleteLabel>>, TError,DeleteLabelMutationVariables, TContext>, request?: SecondParameter<typeof orvalFetch>}
): UseMutationOptions<Awaited<ReturnType<typeof deleteLabel>>, TError,DeleteLabelMutationVariables, TContext> => {

const mutationKey = getDeleteLabelMutationKey();
const {mutation: mutationOptions, request: requestOptions} = options ?
      options.mutation && 'mutationKey' in options.mutation && options.mutation.mutationKey ?
      options
      : {...options, mutation: {...options.mutation, mutationKey}}
      : {mutation: { mutationKey, }, request: undefined};




      const mutationFn: MutationFunction<Awaited<ReturnType<typeof deleteLabel>>, DeleteLabelMutationVariables> = (props) => {
          const {owner,repo,label} = props ?? {};

          return  deleteLabel(owner,repo,label,requestOptions)
        }






  return  { mutationFn, ...mutationOptions }}

    export type DeleteLabelMutationResult = NonNullable<Awaited<ReturnType<typeof deleteLabel>>>

    export type DeleteLabelMutationError = ErrorType<ErrorBody>
    export type DeleteLabelMutationVariables = {owner: string;repo: string;label: string}

    /**
 * Scope: write.
 * @summary Delete a label
 */
export const useDeleteLabel = <TError = ErrorType<ErrorBody>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof deleteLabel>>, TError,DeleteLabelMutationVariables, TContext>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient): UseMutationResult<
        Awaited<ReturnType<typeof deleteLabel>>,
        TError,
        DeleteLabelMutationVariables,
        TContext
      > => {
      return useMutation(getDeleteLabelMutationOptions(options), queryClient);
    }

export const getListPullsUrl = (owner: string,
    repo: string,
    params?: ListPullsParams,) => {
  const normalizedParams = new URLSearchParams();

  Object.entries(params || {}).forEach(([key, value]) => {
    const explodeParameters = ["label","assignee"];

    if (Array.isArray(value) && explodeParameters.includes(key)) {
      value.forEach((v) => {
        normalizedParams.append(key, v === null ? 'null' : String(v));
      });
      return;
    }

    if (value !== undefined) {
      normalizedParams.append(key, value === null ? 'null' : String(value))
    }
  });

  const stringifiedParams = normalizedParams.toString();

  return stringifiedParams.length > 0 ? `/api/repos/${encodeURIComponent(String(owner))}/${encodeURIComponent(String(repo))}/pulls?${stringifiedParams}` : `/api/repos/${encodeURIComponent(String(owner))}/${encodeURIComponent(String(repo))}/pulls`
}

/**
 * Scope: read.
 * @summary List pull requests
 */
export const listPulls = async (owner: string,
    repo: string,
    params?: ListPullsParams, options?: Parameters<typeof orvalFetch>[1]): Promise<Pull[]> => {

  return orvalFetch<Pull[]>(getListPullsUrl(owner,repo,params),
  {
    ...options,
    method: 'GET'


  }
);}





export const getListPullsQueryKey = (owner: string,
    repo: string,
    params?: ListPullsParams,) => {
    return [
    `/api/repos/${owner}/${repo}/pulls`, ...(params ? [params] : [])
    ] as const;
    }


export const getListPullsQueryOptions = <TData = Awaited<ReturnType<typeof listPulls>>, TError = ErrorType<ErrorBody>>(owner: string,
    repo: string,
    params?: ListPullsParams, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof listPulls>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
) => {

const {query: queryOptions, request: requestOptions} = options ?? {};

  const queryKey =  queryOptions?.queryKey ?? getListPullsQueryKey(owner,repo,params);



    const queryFn: QueryFunction<Awaited<ReturnType<typeof listPulls>>> = ({ signal }) => listPulls(owner,repo,params, { signal, ...requestOptions });





   return  { queryKey, queryFn, enabled: owner !== null && owner !== undefined && repo !== null && repo !== undefined, ...queryOptions} as UseQueryOptions<Awaited<ReturnType<typeof listPulls>>, TError, TData> & { queryKey: DataTag<QueryKey, TData, TError> }
}

export type ListPullsQueryResult = NonNullable<Awaited<ReturnType<typeof listPulls>>>
export type ListPullsQueryError = ErrorType<ErrorBody>


/**
 * Scope: read.
 * @summary List pull requests
 */
export function useListPulls<TData = Awaited<ReturnType<typeof listPulls>>, TError = ErrorType<ErrorBody>>(
 owner: string,
    repo: string,
    params: undefined |  ListPullsParams, options: { query:Partial<UseQueryOptions<Awaited<ReturnType<typeof listPulls>>, TError, TData>> & Pick<
        DefinedInitialDataOptions<
          Awaited<ReturnType<typeof listPulls>>,
          TError,
          Awaited<ReturnType<typeof listPulls>>
        > , 'initialData'
      >, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  DefinedUseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: read.
 * @summary List pull requests
 */
export function useListPulls<TData = Awaited<ReturnType<typeof listPulls>>, TError = ErrorType<ErrorBody>>(
 owner: string,
    repo: string,
    params?: ListPullsParams, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof listPulls>>, TError, TData>> & Pick<
        UndefinedInitialDataOptions<
          Awaited<ReturnType<typeof listPulls>>,
          TError,
          Awaited<ReturnType<typeof listPulls>>
        > , 'initialData'
      >, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: read.
 * @summary List pull requests
 */
export function useListPulls<TData = Awaited<ReturnType<typeof listPulls>>, TError = ErrorType<ErrorBody>>(
 owner: string,
    repo: string,
    params?: ListPullsParams, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof listPulls>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: read.
 * @summary List pull requests
 */
export function useListPulls<TData = Awaited<ReturnType<typeof listPulls>>, TError = ErrorType<ErrorBody>>(
 owner: string,
    repo: string,
    params?: ListPullsParams, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof listPulls>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
 ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> } {

  const queryOptions = getListPullsQueryOptions(owner,repo,params,options)

  const query = useQuery(queryOptions, queryClient) as  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> };

  return withQueryKey(query, queryOptions.queryKey);
}







export const getCreatePullUrl = (owner: string,
    repo: string,) => {




  return `/api/repos/${encodeURIComponent(String(owner))}/${encodeURIComponent(String(repo))}/pulls`
}

/**
 * Scope: write. actions lists the Actions runs it queued.
 * @summary Open a pull request
 */
export const createPull = async (owner: string,
    repo: string,
    createPullRequest: CreatePullRequest, options?: Parameters<typeof orvalFetch>[1]): Promise<PullWrite> => {

    const getHeaders = (h?: NonNullable<RequestInit['headers']>): Record<string, string | readonly string[]> => {
    if (!h) return {};
    if (h instanceof Headers) return Object.fromEntries(h.entries());
    if (Symbol.iterator in h) {
      return Object.fromEntries(
        Array.from(h as Iterable<Iterable<string>>, (entry) => Array.from(entry) as [string, string]),
      );
    }
    const headers: Record<string, string | readonly string[]> = {};
    for (const [name, value] of Object.entries<string | readonly string[] | undefined>(h)) {
      if (value !== undefined) headers[name] = value;
    }
    return headers;
  };
return orvalFetch<PullWrite>(getCreatePullUrl(owner,repo),
  {
    ...options,
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...getHeaders(options?.headers) },
    body: JSON.stringify(createPullRequest)
  }
);}





export const getCreatePullMutationKey = () => ['createPull'] as const;

export const getCreatePullMutationOptions = <TError = ErrorType<ErrorBody>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof createPull>>, TError,CreatePullMutationVariables, TContext>, request?: SecondParameter<typeof orvalFetch>}
): UseMutationOptions<Awaited<ReturnType<typeof createPull>>, TError,CreatePullMutationVariables, TContext> => {

const mutationKey = getCreatePullMutationKey();
const {mutation: mutationOptions, request: requestOptions} = options ?
      options.mutation && 'mutationKey' in options.mutation && options.mutation.mutationKey ?
      options
      : {...options, mutation: {...options.mutation, mutationKey}}
      : {mutation: { mutationKey, }, request: undefined};




      const mutationFn: MutationFunction<Awaited<ReturnType<typeof createPull>>, CreatePullMutationVariables> = (props) => {
          const {owner,repo,data} = props ?? {};

          return  createPull(owner,repo,data,requestOptions)
        }






  return  { mutationFn, ...mutationOptions }}

    export type CreatePullMutationResult = NonNullable<Awaited<ReturnType<typeof createPull>>>
    export type CreatePullMutationBody = CreatePullRequest
    export type CreatePullMutationError = ErrorType<ErrorBody>
    export type CreatePullMutationVariables = {owner: string;repo: string;data: CreatePullRequest}

    /**
 * Scope: write. actions lists the Actions runs it queued.
 * @summary Open a pull request
 */
export const useCreatePull = <TError = ErrorType<ErrorBody>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof createPull>>, TError,CreatePullMutationVariables, TContext>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient): UseMutationResult<
        Awaited<ReturnType<typeof createPull>>,
        TError,
        CreatePullMutationVariables,
        TContext
      > => {
      return useMutation(getCreatePullMutationOptions(options), queryClient);
    }

export const getGetPullUrl = (owner: string,
    repo: string,
    number: number,) => {




  return `/api/repos/${encodeURIComponent(String(owner))}/${encodeURIComponent(String(repo))}/pulls/${encodeURIComponent(String(number))}`
}

/**
 * Scope: read.
 * @summary Get a pull request with its merge status, reviews, comments and checks
 */
export const getPull = async (owner: string,
    repo: string,
    number: number, options?: Parameters<typeof orvalFetch>[1]): Promise<PullView> => {

  return orvalFetch<PullView>(getGetPullUrl(owner,repo,number),
  {
    ...options,
    method: 'GET'


  }
);}





export const getGetPullQueryKey = (owner: string,
    repo: string,
    number: number,) => {
    return [
    `/api/repos/${owner}/${repo}/pulls/${number}`
    ] as const;
    }


export const getGetPullQueryOptions = <TData = Awaited<ReturnType<typeof getPull>>, TError = ErrorType<ErrorBody>>(owner: string,
    repo: string,
    number: number, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof getPull>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
) => {

const {query: queryOptions, request: requestOptions} = options ?? {};

  const queryKey =  queryOptions?.queryKey ?? getGetPullQueryKey(owner,repo,number);



    const queryFn: QueryFunction<Awaited<ReturnType<typeof getPull>>> = ({ signal }) => getPull(owner,repo,number, { signal, ...requestOptions });





   return  { queryKey, queryFn, enabled: owner !== null && owner !== undefined && repo !== null && repo !== undefined && number !== null && number !== undefined, ...queryOptions} as UseQueryOptions<Awaited<ReturnType<typeof getPull>>, TError, TData> & { queryKey: DataTag<QueryKey, TData, TError> }
}

export type GetPullQueryResult = NonNullable<Awaited<ReturnType<typeof getPull>>>
export type GetPullQueryError = ErrorType<ErrorBody>


/**
 * Scope: read.
 * @summary Get a pull request with its merge status, reviews, comments and checks
 */
export function useGetPull<TData = Awaited<ReturnType<typeof getPull>>, TError = ErrorType<ErrorBody>>(
 owner: string,
    repo: string,
    number: number, options: { query:Partial<UseQueryOptions<Awaited<ReturnType<typeof getPull>>, TError, TData>> & Pick<
        DefinedInitialDataOptions<
          Awaited<ReturnType<typeof getPull>>,
          TError,
          Awaited<ReturnType<typeof getPull>>
        > , 'initialData'
      >, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  DefinedUseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: read.
 * @summary Get a pull request with its merge status, reviews, comments and checks
 */
export function useGetPull<TData = Awaited<ReturnType<typeof getPull>>, TError = ErrorType<ErrorBody>>(
 owner: string,
    repo: string,
    number: number, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof getPull>>, TError, TData>> & Pick<
        UndefinedInitialDataOptions<
          Awaited<ReturnType<typeof getPull>>,
          TError,
          Awaited<ReturnType<typeof getPull>>
        > , 'initialData'
      >, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: read.
 * @summary Get a pull request with its merge status, reviews, comments and checks
 */
export function useGetPull<TData = Awaited<ReturnType<typeof getPull>>, TError = ErrorType<ErrorBody>>(
 owner: string,
    repo: string,
    number: number, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof getPull>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: read.
 * @summary Get a pull request with its merge status, reviews, comments and checks
 */
export function useGetPull<TData = Awaited<ReturnType<typeof getPull>>, TError = ErrorType<ErrorBody>>(
 owner: string,
    repo: string,
    number: number, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof getPull>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
 ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> } {

  const queryOptions = getGetPullQueryOptions(owner,repo,number,options)

  const query = useQuery(queryOptions, queryClient) as  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> };

  return withQueryKey(query, queryOptions.queryKey);
}







export const getEditPullUrl = (owner: string,
    repo: string,
    number: number,) => {




  return `/api/repos/${encodeURIComponent(String(owner))}/${encodeURIComponent(String(repo))}/pulls/${encodeURIComponent(String(number))}`
}

/**
 * Scope: write. Each change is recorded as its own event; event_id is the last one. Reopening syncs the pull request with its head branch, and is refused if that branch was deleted.
 * @summary Edit a pull request
 */
export const editPull = async (owner: string,
    repo: string,
    number: number,
    editItemRequest: EditItemRequest, options?: Parameters<typeof orvalFetch>[1]): Promise<PullWrite> => {

    const getHeaders = (h?: NonNullable<RequestInit['headers']>): Record<string, string | readonly string[]> => {
    if (!h) return {};
    if (h instanceof Headers) return Object.fromEntries(h.entries());
    if (Symbol.iterator in h) {
      return Object.fromEntries(
        Array.from(h as Iterable<Iterable<string>>, (entry) => Array.from(entry) as [string, string]),
      );
    }
    const headers: Record<string, string | readonly string[]> = {};
    for (const [name, value] of Object.entries<string | readonly string[] | undefined>(h)) {
      if (value !== undefined) headers[name] = value;
    }
    return headers;
  };
return orvalFetch<PullWrite>(getEditPullUrl(owner,repo,number),
  {
    ...options,
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', ...getHeaders(options?.headers) },
    body: JSON.stringify(editItemRequest)
  }
);}





export const getEditPullMutationKey = () => ['editPull'] as const;

export const getEditPullMutationOptions = <TError = ErrorType<ErrorBody>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof editPull>>, TError,EditPullMutationVariables, TContext>, request?: SecondParameter<typeof orvalFetch>}
): UseMutationOptions<Awaited<ReturnType<typeof editPull>>, TError,EditPullMutationVariables, TContext> => {

const mutationKey = getEditPullMutationKey();
const {mutation: mutationOptions, request: requestOptions} = options ?
      options.mutation && 'mutationKey' in options.mutation && options.mutation.mutationKey ?
      options
      : {...options, mutation: {...options.mutation, mutationKey}}
      : {mutation: { mutationKey, }, request: undefined};




      const mutationFn: MutationFunction<Awaited<ReturnType<typeof editPull>>, EditPullMutationVariables> = (props) => {
          const {owner,repo,number,data} = props ?? {};

          return  editPull(owner,repo,number,data,requestOptions)
        }






  return  { mutationFn, ...mutationOptions }}

    export type EditPullMutationResult = NonNullable<Awaited<ReturnType<typeof editPull>>>
    export type EditPullMutationBody = EditItemRequest
    export type EditPullMutationError = ErrorType<ErrorBody>
    export type EditPullMutationVariables = {owner: string;repo: string;number: number;data: EditItemRequest}

    /**
 * Scope: write. Each change is recorded as its own event; event_id is the last one. Reopening syncs the pull request with its head branch, and is refused if that branch was deleted.
 * @summary Edit a pull request
 */
export const useEditPull = <TError = ErrorType<ErrorBody>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof editPull>>, TError,EditPullMutationVariables, TContext>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient): UseMutationResult<
        Awaited<ReturnType<typeof editPull>>,
        TError,
        EditPullMutationVariables,
        TContext
      > => {
      return useMutation(getEditPullMutationOptions(options), queryClient);
    }

export const getCommentPullUrl = (owner: string,
    repo: string,
    number: number,) => {




  return `/api/repos/${encodeURIComponent(String(owner))}/${encodeURIComponent(String(repo))}/pulls/${encodeURIComponent(String(number))}/comments`
}

/**
 * Scope: write.
 * @summary Comment on a pull request, optionally on a line of its diff
 */
export const commentPull = async (owner: string,
    repo: string,
    number: number,
    commentRequest: CommentRequest, options?: Parameters<typeof orvalFetch>[1]): Promise<CommentWrite> => {

    const getHeaders = (h?: NonNullable<RequestInit['headers']>): Record<string, string | readonly string[]> => {
    if (!h) return {};
    if (h instanceof Headers) return Object.fromEntries(h.entries());
    if (Symbol.iterator in h) {
      return Object.fromEntries(
        Array.from(h as Iterable<Iterable<string>>, (entry) => Array.from(entry) as [string, string]),
      );
    }
    const headers: Record<string, string | readonly string[]> = {};
    for (const [name, value] of Object.entries<string | readonly string[] | undefined>(h)) {
      if (value !== undefined) headers[name] = value;
    }
    return headers;
  };
return orvalFetch<CommentWrite>(getCommentPullUrl(owner,repo,number),
  {
    ...options,
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...getHeaders(options?.headers) },
    body: JSON.stringify(commentRequest)
  }
);}





export const getCommentPullMutationKey = () => ['commentPull'] as const;

export const getCommentPullMutationOptions = <TError = ErrorType<ErrorBody>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof commentPull>>, TError,CommentPullMutationVariables, TContext>, request?: SecondParameter<typeof orvalFetch>}
): UseMutationOptions<Awaited<ReturnType<typeof commentPull>>, TError,CommentPullMutationVariables, TContext> => {

const mutationKey = getCommentPullMutationKey();
const {mutation: mutationOptions, request: requestOptions} = options ?
      options.mutation && 'mutationKey' in options.mutation && options.mutation.mutationKey ?
      options
      : {...options, mutation: {...options.mutation, mutationKey}}
      : {mutation: { mutationKey, }, request: undefined};




      const mutationFn: MutationFunction<Awaited<ReturnType<typeof commentPull>>, CommentPullMutationVariables> = (props) => {
          const {owner,repo,number,data} = props ?? {};

          return  commentPull(owner,repo,number,data,requestOptions)
        }






  return  { mutationFn, ...mutationOptions }}

    export type CommentPullMutationResult = NonNullable<Awaited<ReturnType<typeof commentPull>>>
    export type CommentPullMutationBody = CommentRequest
    export type CommentPullMutationError = ErrorType<ErrorBody>
    export type CommentPullMutationVariables = {owner: string;repo: string;number: number;data: CommentRequest}

    /**
 * Scope: write.
 * @summary Comment on a pull request, optionally on a line of its diff
 */
export const useCommentPull = <TError = ErrorType<ErrorBody>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof commentPull>>, TError,CommentPullMutationVariables, TContext>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient): UseMutationResult<
        Awaited<ReturnType<typeof commentPull>>,
        TError,
        CommentPullMutationVariables,
        TContext
      > => {
      return useMutation(getCommentPullMutationOptions(options), queryClient);
    }

export const getListPullCommitsUrl = (owner: string,
    repo: string,
    number: number,) => {




  return `/api/repos/${encodeURIComponent(String(owner))}/${encodeURIComponent(String(repo))}/pulls/${encodeURIComponent(String(number))}/commits`
}

/**
 * Scope: read.
 * @summary List a pull request's commits
 */
export const listPullCommits = async (owner: string,
    repo: string,
    number: number, options?: Parameters<typeof orvalFetch>[1]): Promise<Commit[]> => {

  return orvalFetch<Commit[]>(getListPullCommitsUrl(owner,repo,number),
  {
    ...options,
    method: 'GET'


  }
);}





export const getListPullCommitsQueryKey = (owner: string,
    repo: string,
    number: number,) => {
    return [
    `/api/repos/${owner}/${repo}/pulls/${number}/commits`
    ] as const;
    }


export const getListPullCommitsQueryOptions = <TData = Awaited<ReturnType<typeof listPullCommits>>, TError = ErrorType<ErrorBody>>(owner: string,
    repo: string,
    number: number, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof listPullCommits>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
) => {

const {query: queryOptions, request: requestOptions} = options ?? {};

  const queryKey =  queryOptions?.queryKey ?? getListPullCommitsQueryKey(owner,repo,number);



    const queryFn: QueryFunction<Awaited<ReturnType<typeof listPullCommits>>> = ({ signal }) => listPullCommits(owner,repo,number, { signal, ...requestOptions });





   return  { queryKey, queryFn, enabled: owner !== null && owner !== undefined && repo !== null && repo !== undefined && number !== null && number !== undefined, ...queryOptions} as UseQueryOptions<Awaited<ReturnType<typeof listPullCommits>>, TError, TData> & { queryKey: DataTag<QueryKey, TData, TError> }
}

export type ListPullCommitsQueryResult = NonNullable<Awaited<ReturnType<typeof listPullCommits>>>
export type ListPullCommitsQueryError = ErrorType<ErrorBody>


/**
 * Scope: read.
 * @summary List a pull request's commits
 */
export function useListPullCommits<TData = Awaited<ReturnType<typeof listPullCommits>>, TError = ErrorType<ErrorBody>>(
 owner: string,
    repo: string,
    number: number, options: { query:Partial<UseQueryOptions<Awaited<ReturnType<typeof listPullCommits>>, TError, TData>> & Pick<
        DefinedInitialDataOptions<
          Awaited<ReturnType<typeof listPullCommits>>,
          TError,
          Awaited<ReturnType<typeof listPullCommits>>
        > , 'initialData'
      >, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  DefinedUseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: read.
 * @summary List a pull request's commits
 */
export function useListPullCommits<TData = Awaited<ReturnType<typeof listPullCommits>>, TError = ErrorType<ErrorBody>>(
 owner: string,
    repo: string,
    number: number, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof listPullCommits>>, TError, TData>> & Pick<
        UndefinedInitialDataOptions<
          Awaited<ReturnType<typeof listPullCommits>>,
          TError,
          Awaited<ReturnType<typeof listPullCommits>>
        > , 'initialData'
      >, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: read.
 * @summary List a pull request's commits
 */
export function useListPullCommits<TData = Awaited<ReturnType<typeof listPullCommits>>, TError = ErrorType<ErrorBody>>(
 owner: string,
    repo: string,
    number: number, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof listPullCommits>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: read.
 * @summary List a pull request's commits
 */
export function useListPullCommits<TData = Awaited<ReturnType<typeof listPullCommits>>, TError = ErrorType<ErrorBody>>(
 owner: string,
    repo: string,
    number: number, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof listPullCommits>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
 ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> } {

  const queryOptions = getListPullCommitsQueryOptions(owner,repo,number,options)

  const query = useQuery(queryOptions, queryClient) as  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> };

  return withQueryKey(query, queryOptions.queryKey);
}







export const getGetPullDiffUrl = (owner: string,
    repo: string,
    number: number,) => {




  return `/api/repos/${encodeURIComponent(String(owner))}/${encodeURIComponent(String(repo))}/pulls/${encodeURIComponent(String(number))}/diff`
}

/**
 * Scope: read.
 * @summary The unified diff against the merge base
 */
export const getPullDiff = async (owner: string,
    repo: string,
    number: number, options?: Parameters<typeof orvalFetch>[1]): Promise<string> => {

  return orvalFetch<string>(getGetPullDiffUrl(owner,repo,number),
  {
    ...options,
    method: 'GET'


  }
);}





export const getGetPullDiffQueryKey = (owner: string,
    repo: string,
    number: number,) => {
    return [
    `/api/repos/${owner}/${repo}/pulls/${number}/diff`
    ] as const;
    }


export const getGetPullDiffQueryOptions = <TData = Awaited<ReturnType<typeof getPullDiff>>, TError = ErrorType<ErrorBody>>(owner: string,
    repo: string,
    number: number, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof getPullDiff>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
) => {

const {query: queryOptions, request: requestOptions} = options ?? {};

  const queryKey =  queryOptions?.queryKey ?? getGetPullDiffQueryKey(owner,repo,number);



    const queryFn: QueryFunction<Awaited<ReturnType<typeof getPullDiff>>> = ({ signal }) => getPullDiff(owner,repo,number, { signal, ...requestOptions });





   return  { queryKey, queryFn, enabled: owner !== null && owner !== undefined && repo !== null && repo !== undefined && number !== null && number !== undefined, ...queryOptions} as UseQueryOptions<Awaited<ReturnType<typeof getPullDiff>>, TError, TData> & { queryKey: DataTag<QueryKey, TData, TError> }
}

export type GetPullDiffQueryResult = NonNullable<Awaited<ReturnType<typeof getPullDiff>>>
export type GetPullDiffQueryError = ErrorType<ErrorBody>


/**
 * Scope: read.
 * @summary The unified diff against the merge base
 */
export function useGetPullDiff<TData = Awaited<ReturnType<typeof getPullDiff>>, TError = ErrorType<ErrorBody>>(
 owner: string,
    repo: string,
    number: number, options: { query:Partial<UseQueryOptions<Awaited<ReturnType<typeof getPullDiff>>, TError, TData>> & Pick<
        DefinedInitialDataOptions<
          Awaited<ReturnType<typeof getPullDiff>>,
          TError,
          Awaited<ReturnType<typeof getPullDiff>>
        > , 'initialData'
      >, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  DefinedUseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: read.
 * @summary The unified diff against the merge base
 */
export function useGetPullDiff<TData = Awaited<ReturnType<typeof getPullDiff>>, TError = ErrorType<ErrorBody>>(
 owner: string,
    repo: string,
    number: number, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof getPullDiff>>, TError, TData>> & Pick<
        UndefinedInitialDataOptions<
          Awaited<ReturnType<typeof getPullDiff>>,
          TError,
          Awaited<ReturnType<typeof getPullDiff>>
        > , 'initialData'
      >, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: read.
 * @summary The unified diff against the merge base
 */
export function useGetPullDiff<TData = Awaited<ReturnType<typeof getPullDiff>>, TError = ErrorType<ErrorBody>>(
 owner: string,
    repo: string,
    number: number, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof getPullDiff>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: read.
 * @summary The unified diff against the merge base
 */
export function useGetPullDiff<TData = Awaited<ReturnType<typeof getPullDiff>>, TError = ErrorType<ErrorBody>>(
 owner: string,
    repo: string,
    number: number, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof getPullDiff>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
 ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> } {

  const queryOptions = getGetPullDiffQueryOptions(owner,repo,number,options)

  const query = useQuery(queryOptions, queryClient) as  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> };

  return withQueryKey(query, queryOptions.queryKey);
}







export const getListPullFilesUrl = (owner: string,
    repo: string,
    number: number,) => {




  return `/api/repos/${encodeURIComponent(String(owner))}/${encodeURIComponent(String(repo))}/pulls/${encodeURIComponent(String(number))}/files`
}

/**
 * Scope: read.
 * @summary List changed files
 */
export const listPullFiles = async (owner: string,
    repo: string,
    number: number, options?: Parameters<typeof orvalFetch>[1]): Promise<FileChange[]> => {

  return orvalFetch<FileChange[]>(getListPullFilesUrl(owner,repo,number),
  {
    ...options,
    method: 'GET'


  }
);}





export const getListPullFilesQueryKey = (owner: string,
    repo: string,
    number: number,) => {
    return [
    `/api/repos/${owner}/${repo}/pulls/${number}/files`
    ] as const;
    }


export const getListPullFilesQueryOptions = <TData = Awaited<ReturnType<typeof listPullFiles>>, TError = ErrorType<ErrorBody>>(owner: string,
    repo: string,
    number: number, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof listPullFiles>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
) => {

const {query: queryOptions, request: requestOptions} = options ?? {};

  const queryKey =  queryOptions?.queryKey ?? getListPullFilesQueryKey(owner,repo,number);



    const queryFn: QueryFunction<Awaited<ReturnType<typeof listPullFiles>>> = ({ signal }) => listPullFiles(owner,repo,number, { signal, ...requestOptions });





   return  { queryKey, queryFn, enabled: owner !== null && owner !== undefined && repo !== null && repo !== undefined && number !== null && number !== undefined, ...queryOptions} as UseQueryOptions<Awaited<ReturnType<typeof listPullFiles>>, TError, TData> & { queryKey: DataTag<QueryKey, TData, TError> }
}

export type ListPullFilesQueryResult = NonNullable<Awaited<ReturnType<typeof listPullFiles>>>
export type ListPullFilesQueryError = ErrorType<ErrorBody>


/**
 * Scope: read.
 * @summary List changed files
 */
export function useListPullFiles<TData = Awaited<ReturnType<typeof listPullFiles>>, TError = ErrorType<ErrorBody>>(
 owner: string,
    repo: string,
    number: number, options: { query:Partial<UseQueryOptions<Awaited<ReturnType<typeof listPullFiles>>, TError, TData>> & Pick<
        DefinedInitialDataOptions<
          Awaited<ReturnType<typeof listPullFiles>>,
          TError,
          Awaited<ReturnType<typeof listPullFiles>>
        > , 'initialData'
      >, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  DefinedUseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: read.
 * @summary List changed files
 */
export function useListPullFiles<TData = Awaited<ReturnType<typeof listPullFiles>>, TError = ErrorType<ErrorBody>>(
 owner: string,
    repo: string,
    number: number, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof listPullFiles>>, TError, TData>> & Pick<
        UndefinedInitialDataOptions<
          Awaited<ReturnType<typeof listPullFiles>>,
          TError,
          Awaited<ReturnType<typeof listPullFiles>>
        > , 'initialData'
      >, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: read.
 * @summary List changed files
 */
export function useListPullFiles<TData = Awaited<ReturnType<typeof listPullFiles>>, TError = ErrorType<ErrorBody>>(
 owner: string,
    repo: string,
    number: number, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof listPullFiles>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: read.
 * @summary List changed files
 */
export function useListPullFiles<TData = Awaited<ReturnType<typeof listPullFiles>>, TError = ErrorType<ErrorBody>>(
 owner: string,
    repo: string,
    number: number, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof listPullFiles>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
 ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> } {

  const queryOptions = getListPullFilesQueryOptions(owner,repo,number,options)

  const query = useQuery(queryOptions, queryClient) as  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> };

  return withQueryKey(query, queryOptions.queryKey);
}







export const getMergePullUrl = (owner: string,
    repo: string,
    number: number,) => {




  return `/api/repos/${encodeURIComponent(String(owner))}/${encodeURIComponent(String(repo))}/pulls/${encodeURIComponent(String(number))}/merge`
}

/**
 * Scope: write. Returns 409 on conflicts, when a branch moved, or when head_sha doesn't match the head branch.
 * @summary Merge a pull request
 */
export const mergePull = async (owner: string,
    repo: string,
    number: number,
    mergeRequest: MergeRequest, options?: Parameters<typeof orvalFetch>[1]): Promise<PullWrite> => {

    const getHeaders = (h?: NonNullable<RequestInit['headers']>): Record<string, string | readonly string[]> => {
    if (!h) return {};
    if (h instanceof Headers) return Object.fromEntries(h.entries());
    if (Symbol.iterator in h) {
      return Object.fromEntries(
        Array.from(h as Iterable<Iterable<string>>, (entry) => Array.from(entry) as [string, string]),
      );
    }
    const headers: Record<string, string | readonly string[]> = {};
    for (const [name, value] of Object.entries<string | readonly string[] | undefined>(h)) {
      if (value !== undefined) headers[name] = value;
    }
    return headers;
  };
return orvalFetch<PullWrite>(getMergePullUrl(owner,repo,number),
  {
    ...options,
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...getHeaders(options?.headers) },
    body: JSON.stringify(mergeRequest)
  }
);}





export const getMergePullMutationKey = () => ['mergePull'] as const;

export const getMergePullMutationOptions = <TError = ErrorType<ErrorBody>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof mergePull>>, TError,MergePullMutationVariables, TContext>, request?: SecondParameter<typeof orvalFetch>}
): UseMutationOptions<Awaited<ReturnType<typeof mergePull>>, TError,MergePullMutationVariables, TContext> => {

const mutationKey = getMergePullMutationKey();
const {mutation: mutationOptions, request: requestOptions} = options ?
      options.mutation && 'mutationKey' in options.mutation && options.mutation.mutationKey ?
      options
      : {...options, mutation: {...options.mutation, mutationKey}}
      : {mutation: { mutationKey, }, request: undefined};




      const mutationFn: MutationFunction<Awaited<ReturnType<typeof mergePull>>, MergePullMutationVariables> = (props) => {
          const {owner,repo,number,data} = props ?? {};

          return  mergePull(owner,repo,number,data,requestOptions)
        }






  return  { mutationFn, ...mutationOptions }}

    export type MergePullMutationResult = NonNullable<Awaited<ReturnType<typeof mergePull>>>
    export type MergePullMutationBody = MergeRequest
    export type MergePullMutationError = ErrorType<ErrorBody>
    export type MergePullMutationVariables = {owner: string;repo: string;number: number;data: MergeRequest}

    /**
 * Scope: write. Returns 409 on conflicts, when a branch moved, or when head_sha doesn't match the head branch.
 * @summary Merge a pull request
 */
export const useMergePull = <TError = ErrorType<ErrorBody>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof mergePull>>, TError,MergePullMutationVariables, TContext>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient): UseMutationResult<
        Awaited<ReturnType<typeof mergePull>>,
        TError,
        MergePullMutationVariables,
        TContext
      > => {
      return useMutation(getMergePullMutationOptions(options), queryClient);
    }

export const getSendReviewMessageUrl = (owner: string,
    repo: string,
    number: number,) => {




  return `/api/repos/${encodeURIComponent(String(owner))}/${encodeURIComponent(String(repo))}/pulls/${encodeURIComponent(String(number))}/message`
}

/**
 * Scope: write, with the signature of one of the caller's passkeys. The machine that opened the pull request delivers it, to a new chat when that one can't continue; after 10 minutes it expires. Closing or merging the pull request cancels it.
 * @summary Send a review to the chat that opened a pull request
 */
export const sendReviewMessage = async (owner: string,
    repo: string,
    number: number,
    signedRequest: SignedRequest, options?: Parameters<typeof orvalFetch>[1]): Promise<ItemWrite> => {

    const getHeaders = (h?: NonNullable<RequestInit['headers']>): Record<string, string | readonly string[]> => {
    if (!h) return {};
    if (h instanceof Headers) return Object.fromEntries(h.entries());
    if (Symbol.iterator in h) {
      return Object.fromEntries(
        Array.from(h as Iterable<Iterable<string>>, (entry) => Array.from(entry) as [string, string]),
      );
    }
    const headers: Record<string, string | readonly string[]> = {};
    for (const [name, value] of Object.entries<string | readonly string[] | undefined>(h)) {
      if (value !== undefined) headers[name] = value;
    }
    return headers;
  };
return orvalFetch<ItemWrite>(getSendReviewMessageUrl(owner,repo,number),
  {
    ...options,
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...getHeaders(options?.headers) },
    body: JSON.stringify(signedRequest)
  }
);}





export const getSendReviewMessageMutationKey = () => ['sendReviewMessage'] as const;

export const getSendReviewMessageMutationOptions = <TError = ErrorType<ErrorBody>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof sendReviewMessage>>, TError,SendReviewMessageMutationVariables, TContext>, request?: SecondParameter<typeof orvalFetch>}
): UseMutationOptions<Awaited<ReturnType<typeof sendReviewMessage>>, TError,SendReviewMessageMutationVariables, TContext> => {

const mutationKey = getSendReviewMessageMutationKey();
const {mutation: mutationOptions, request: requestOptions} = options ?
      options.mutation && 'mutationKey' in options.mutation && options.mutation.mutationKey ?
      options
      : {...options, mutation: {...options.mutation, mutationKey}}
      : {mutation: { mutationKey, }, request: undefined};




      const mutationFn: MutationFunction<Awaited<ReturnType<typeof sendReviewMessage>>, SendReviewMessageMutationVariables> = (props) => {
          const {owner,repo,number,data} = props ?? {};

          return  sendReviewMessage(owner,repo,number,data,requestOptions)
        }






  return  { mutationFn, ...mutationOptions }}

    export type SendReviewMessageMutationResult = NonNullable<Awaited<ReturnType<typeof sendReviewMessage>>>
    export type SendReviewMessageMutationBody = SignedRequest
    export type SendReviewMessageMutationError = ErrorType<ErrorBody>
    export type SendReviewMessageMutationVariables = {owner: string;repo: string;number: number;data: SignedRequest}

    /**
 * Scope: write, with the signature of one of the caller's passkeys. The machine that opened the pull request delivers it, to a new chat when that one can't continue; after 10 minutes it expires. Closing or merging the pull request cancels it.
 * @summary Send a review to the chat that opened a pull request
 */
export const useSendReviewMessage = <TError = ErrorType<ErrorBody>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof sendReviewMessage>>, TError,SendReviewMessageMutationVariables, TContext>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient): UseMutationResult<
        Awaited<ReturnType<typeof sendReviewMessage>>,
        TError,
        SendReviewMessageMutationVariables,
        TContext
      > => {
      return useMutation(getSendReviewMessageMutationOptions(options), queryClient);
    }

export const getAnswerReviewMessageUrl = (owner: string,
    repo: string,
    number: number,) => {




  return `/api/repos/${encodeURIComponent(String(owner))}/${encodeURIComponent(String(repo))}/pulls/${encodeURIComponent(String(number))}/message`
}

/**
 * Scope: write, from the pull request's machine. A review can be taken once, and is sent from then on. With reason, a taken one is marked as failed, which notifies the login's devices.
 * @summary Take a waiting review to deliver it, or say why it failed
 */
export const answerReviewMessage = async (owner: string,
    repo: string,
    number: number,
    answerMessageRequest: AnswerMessageRequest, options?: Parameters<typeof orvalFetch>[1]): Promise<ItemWrite> => {

    const getHeaders = (h?: NonNullable<RequestInit['headers']>): Record<string, string | readonly string[]> => {
    if (!h) return {};
    if (h instanceof Headers) return Object.fromEntries(h.entries());
    if (Symbol.iterator in h) {
      return Object.fromEntries(
        Array.from(h as Iterable<Iterable<string>>, (entry) => Array.from(entry) as [string, string]),
      );
    }
    const headers: Record<string, string | readonly string[]> = {};
    for (const [name, value] of Object.entries<string | readonly string[] | undefined>(h)) {
      if (value !== undefined) headers[name] = value;
    }
    return headers;
  };
return orvalFetch<ItemWrite>(getAnswerReviewMessageUrl(owner,repo,number),
  {
    ...options,
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', ...getHeaders(options?.headers) },
    body: JSON.stringify(answerMessageRequest)
  }
);}





export const getAnswerReviewMessageMutationKey = () => ['answerReviewMessage'] as const;

export const getAnswerReviewMessageMutationOptions = <TError = ErrorType<ErrorBody>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof answerReviewMessage>>, TError,AnswerReviewMessageMutationVariables, TContext>, request?: SecondParameter<typeof orvalFetch>}
): UseMutationOptions<Awaited<ReturnType<typeof answerReviewMessage>>, TError,AnswerReviewMessageMutationVariables, TContext> => {

const mutationKey = getAnswerReviewMessageMutationKey();
const {mutation: mutationOptions, request: requestOptions} = options ?
      options.mutation && 'mutationKey' in options.mutation && options.mutation.mutationKey ?
      options
      : {...options, mutation: {...options.mutation, mutationKey}}
      : {mutation: { mutationKey, }, request: undefined};




      const mutationFn: MutationFunction<Awaited<ReturnType<typeof answerReviewMessage>>, AnswerReviewMessageMutationVariables> = (props) => {
          const {owner,repo,number,data} = props ?? {};

          return  answerReviewMessage(owner,repo,number,data,requestOptions)
        }






  return  { mutationFn, ...mutationOptions }}

    export type AnswerReviewMessageMutationResult = NonNullable<Awaited<ReturnType<typeof answerReviewMessage>>>
    export type AnswerReviewMessageMutationBody = AnswerMessageRequest
    export type AnswerReviewMessageMutationError = ErrorType<ErrorBody>
    export type AnswerReviewMessageMutationVariables = {owner: string;repo: string;number: number;data: AnswerMessageRequest}

    /**
 * Scope: write, from the pull request's machine. A review can be taken once, and is sent from then on. With reason, a taken one is marked as failed, which notifies the login's devices.
 * @summary Take a waiting review to deliver it, or say why it failed
 */
export const useAnswerReviewMessage = <TError = ErrorType<ErrorBody>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof answerReviewMessage>>, TError,AnswerReviewMessageMutationVariables, TContext>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient): UseMutationResult<
        Awaited<ReturnType<typeof answerReviewMessage>>,
        TError,
        AnswerReviewMessageMutationVariables,
        TContext
      > => {
      return useMutation(getAnswerReviewMessageMutationOptions(options), queryClient);
    }

export const getChallengeReviewMessageUrl = (owner: string,
    repo: string,
    number: number,) => {




  return `/api/repos/${encodeURIComponent(String(owner))}/${encodeURIComponent(String(repo))}/pulls/${encodeURIComponent(String(number))}/message/challenge`
}

/**
 * Scope: write. Returns the options for navigator.credentials.get. The signature is good once, within 5 minutes, for this review and text. Returns 409 when the pull request isn't open or wasn't opened from a machine, the review has no text, or another one is waiting.
 * @summary Ask for the signature that sending a review to an agent needs
 */
export const challengeReviewMessage = async (owner: string,
    repo: string,
    number: number,
    reviewTerms: ReviewTerms, options?: Parameters<typeof orvalFetch>[1]): Promise<PasskeyOptions> => {

    const getHeaders = (h?: NonNullable<RequestInit['headers']>): Record<string, string | readonly string[]> => {
    if (!h) return {};
    if (h instanceof Headers) return Object.fromEntries(h.entries());
    if (Symbol.iterator in h) {
      return Object.fromEntries(
        Array.from(h as Iterable<Iterable<string>>, (entry) => Array.from(entry) as [string, string]),
      );
    }
    const headers: Record<string, string | readonly string[]> = {};
    for (const [name, value] of Object.entries<string | readonly string[] | undefined>(h)) {
      if (value !== undefined) headers[name] = value;
    }
    return headers;
  };
return orvalFetch<PasskeyOptions>(getChallengeReviewMessageUrl(owner,repo,number),
  {
    ...options,
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...getHeaders(options?.headers) },
    body: JSON.stringify(reviewTerms)
  }
);}





export const getChallengeReviewMessageMutationKey = () => ['challengeReviewMessage'] as const;

export const getChallengeReviewMessageMutationOptions = <TError = ErrorType<ErrorBody>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof challengeReviewMessage>>, TError,ChallengeReviewMessageMutationVariables, TContext>, request?: SecondParameter<typeof orvalFetch>}
): UseMutationOptions<Awaited<ReturnType<typeof challengeReviewMessage>>, TError,ChallengeReviewMessageMutationVariables, TContext> => {

const mutationKey = getChallengeReviewMessageMutationKey();
const {mutation: mutationOptions, request: requestOptions} = options ?
      options.mutation && 'mutationKey' in options.mutation && options.mutation.mutationKey ?
      options
      : {...options, mutation: {...options.mutation, mutationKey}}
      : {mutation: { mutationKey, }, request: undefined};




      const mutationFn: MutationFunction<Awaited<ReturnType<typeof challengeReviewMessage>>, ChallengeReviewMessageMutationVariables> = (props) => {
          const {owner,repo,number,data} = props ?? {};

          return  challengeReviewMessage(owner,repo,number,data,requestOptions)
        }






  return  { mutationFn, ...mutationOptions }}

    export type ChallengeReviewMessageMutationResult = NonNullable<Awaited<ReturnType<typeof challengeReviewMessage>>>
    export type ChallengeReviewMessageMutationBody = ReviewTerms
    export type ChallengeReviewMessageMutationError = ErrorType<ErrorBody>
    export type ChallengeReviewMessageMutationVariables = {owner: string;repo: string;number: number;data: ReviewTerms}

    /**
 * Scope: write. Returns the options for navigator.credentials.get. The signature is good once, within 5 minutes, for this review and text. Returns 409 when the pull request isn't open or wasn't opened from a machine, the review has no text, or another one is waiting.
 * @summary Ask for the signature that sending a review to an agent needs
 */
export const useChallengeReviewMessage = <TError = ErrorType<ErrorBody>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof challengeReviewMessage>>, TError,ChallengeReviewMessageMutationVariables, TContext>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient): UseMutationResult<
        Awaited<ReturnType<typeof challengeReviewMessage>>,
        TError,
        ChallengeReviewMessageMutationVariables,
        TContext
      > => {
      return useMutation(getChallengeReviewMessageMutationOptions(options), queryClient);
    }

export const getGetPullPatchUrl = (owner: string,
    repo: string,
    number: number,) => {




  return `/api/repos/${encodeURIComponent(String(owner))}/${encodeURIComponent(String(repo))}/pulls/${encodeURIComponent(String(number))}/patch`
}

/**
 * Scope: read.
 * @summary Read structured, highlighted diffs and anchored comments
 */
export const getPullPatch = async (owner: string,
    repo: string,
    number: number, options?: Parameters<typeof orvalFetch>[1]): Promise<PullPatch> => {

  return orvalFetch<PullPatch>(getGetPullPatchUrl(owner,repo,number),
  {
    ...options,
    method: 'GET'


  }
);}





export const getGetPullPatchQueryKey = (owner: string,
    repo: string,
    number: number,) => {
    return [
    `/api/repos/${owner}/${repo}/pulls/${number}/patch`
    ] as const;
    }


export const getGetPullPatchQueryOptions = <TData = Awaited<ReturnType<typeof getPullPatch>>, TError = ErrorType<ErrorBody>>(owner: string,
    repo: string,
    number: number, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof getPullPatch>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
) => {

const {query: queryOptions, request: requestOptions} = options ?? {};

  const queryKey =  queryOptions?.queryKey ?? getGetPullPatchQueryKey(owner,repo,number);



    const queryFn: QueryFunction<Awaited<ReturnType<typeof getPullPatch>>> = ({ signal }) => getPullPatch(owner,repo,number, { signal, ...requestOptions });





   return  { queryKey, queryFn, enabled: owner !== null && owner !== undefined && repo !== null && repo !== undefined && number !== null && number !== undefined, ...queryOptions} as UseQueryOptions<Awaited<ReturnType<typeof getPullPatch>>, TError, TData> & { queryKey: DataTag<QueryKey, TData, TError> }
}

export type GetPullPatchQueryResult = NonNullable<Awaited<ReturnType<typeof getPullPatch>>>
export type GetPullPatchQueryError = ErrorType<ErrorBody>


/**
 * Scope: read.
 * @summary Read structured, highlighted diffs and anchored comments
 */
export function useGetPullPatch<TData = Awaited<ReturnType<typeof getPullPatch>>, TError = ErrorType<ErrorBody>>(
 owner: string,
    repo: string,
    number: number, options: { query:Partial<UseQueryOptions<Awaited<ReturnType<typeof getPullPatch>>, TError, TData>> & Pick<
        DefinedInitialDataOptions<
          Awaited<ReturnType<typeof getPullPatch>>,
          TError,
          Awaited<ReturnType<typeof getPullPatch>>
        > , 'initialData'
      >, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  DefinedUseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: read.
 * @summary Read structured, highlighted diffs and anchored comments
 */
export function useGetPullPatch<TData = Awaited<ReturnType<typeof getPullPatch>>, TError = ErrorType<ErrorBody>>(
 owner: string,
    repo: string,
    number: number, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof getPullPatch>>, TError, TData>> & Pick<
        UndefinedInitialDataOptions<
          Awaited<ReturnType<typeof getPullPatch>>,
          TError,
          Awaited<ReturnType<typeof getPullPatch>>
        > , 'initialData'
      >, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: read.
 * @summary Read structured, highlighted diffs and anchored comments
 */
export function useGetPullPatch<TData = Awaited<ReturnType<typeof getPullPatch>>, TError = ErrorType<ErrorBody>>(
 owner: string,
    repo: string,
    number: number, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof getPullPatch>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: read.
 * @summary Read structured, highlighted diffs and anchored comments
 */
export function useGetPullPatch<TData = Awaited<ReturnType<typeof getPullPatch>>, TError = ErrorType<ErrorBody>>(
 owner: string,
    repo: string,
    number: number, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof getPullPatch>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
 ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> } {

  const queryOptions = getGetPullPatchQueryOptions(owner,repo,number,options)

  const query = useQuery(queryOptions, queryClient) as  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> };

  return withQueryKey(query, queryOptions.queryKey);
}







export const getReviewPullUrl = (owner: string,
    repo: string,
    number: number,) => {




  return `/api/repos/${encodeURIComponent(String(owner))}/${encodeURIComponent(String(repo))}/pulls/${encodeURIComponent(String(number))}/reviews`
}

/**
 * Scope: write. Authors can't approve or request changes on their own pull requests.
 * @summary Review a pull request's current head commit
 */
export const reviewPull = async (owner: string,
    repo: string,
    number: number,
    reviewRequest: ReviewRequest, options?: Parameters<typeof orvalFetch>[1]): Promise<ReviewWrite> => {

    const getHeaders = (h?: NonNullable<RequestInit['headers']>): Record<string, string | readonly string[]> => {
    if (!h) return {};
    if (h instanceof Headers) return Object.fromEntries(h.entries());
    if (Symbol.iterator in h) {
      return Object.fromEntries(
        Array.from(h as Iterable<Iterable<string>>, (entry) => Array.from(entry) as [string, string]),
      );
    }
    const headers: Record<string, string | readonly string[]> = {};
    for (const [name, value] of Object.entries<string | readonly string[] | undefined>(h)) {
      if (value !== undefined) headers[name] = value;
    }
    return headers;
  };
return orvalFetch<ReviewWrite>(getReviewPullUrl(owner,repo,number),
  {
    ...options,
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...getHeaders(options?.headers) },
    body: JSON.stringify(reviewRequest)
  }
);}





export const getReviewPullMutationKey = () => ['reviewPull'] as const;

export const getReviewPullMutationOptions = <TError = ErrorType<ErrorBody>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof reviewPull>>, TError,ReviewPullMutationVariables, TContext>, request?: SecondParameter<typeof orvalFetch>}
): UseMutationOptions<Awaited<ReturnType<typeof reviewPull>>, TError,ReviewPullMutationVariables, TContext> => {

const mutationKey = getReviewPullMutationKey();
const {mutation: mutationOptions, request: requestOptions} = options ?
      options.mutation && 'mutationKey' in options.mutation && options.mutation.mutationKey ?
      options
      : {...options, mutation: {...options.mutation, mutationKey}}
      : {mutation: { mutationKey, }, request: undefined};




      const mutationFn: MutationFunction<Awaited<ReturnType<typeof reviewPull>>, ReviewPullMutationVariables> = (props) => {
          const {owner,repo,number,data} = props ?? {};

          return  reviewPull(owner,repo,number,data,requestOptions)
        }






  return  { mutationFn, ...mutationOptions }}

    export type ReviewPullMutationResult = NonNullable<Awaited<ReturnType<typeof reviewPull>>>
    export type ReviewPullMutationBody = ReviewRequest
    export type ReviewPullMutationError = ErrorType<ErrorBody>
    export type ReviewPullMutationVariables = {owner: string;repo: string;number: number;data: ReviewRequest}

    /**
 * Scope: write. Authors can't approve or request changes on their own pull requests.
 * @summary Review a pull request's current head commit
 */
export const useReviewPull = <TError = ErrorType<ErrorBody>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof reviewPull>>, TError,ReviewPullMutationVariables, TContext>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient): UseMutationResult<
        Awaited<ReturnType<typeof reviewPull>>,
        TError,
        ReviewPullMutationVariables,
        TContext
      > => {
      return useMutation(getReviewPullMutationOptions(options), queryClient);
    }

export const getGetPullStackUrl = (owner: string,
    repo: string,
    number: number,) => {




  return `/api/repos/${encodeURIComponent(String(owner))}/${encodeURIComponent(String(repo))}/pulls/${encodeURIComponent(String(number))}/stack`
}

/**
 * Scope: read. A stack is the open pull requests linked by basing one on another's head branch, bottom first, each after the one it's based on. Empty when the pull request isn't stacked.
 * @summary List the open pull requests stacked with a pull request
 */
export const getPullStack = async (owner: string,
    repo: string,
    number: number, options?: Parameters<typeof orvalFetch>[1]): Promise<StackPull[]> => {

  return orvalFetch<StackPull[]>(getGetPullStackUrl(owner,repo,number),
  {
    ...options,
    method: 'GET'


  }
);}





export const getGetPullStackQueryKey = (owner: string,
    repo: string,
    number: number,) => {
    return [
    `/api/repos/${owner}/${repo}/pulls/${number}/stack`
    ] as const;
    }


export const getGetPullStackQueryOptions = <TData = Awaited<ReturnType<typeof getPullStack>>, TError = ErrorType<ErrorBody>>(owner: string,
    repo: string,
    number: number, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof getPullStack>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
) => {

const {query: queryOptions, request: requestOptions} = options ?? {};

  const queryKey =  queryOptions?.queryKey ?? getGetPullStackQueryKey(owner,repo,number);



    const queryFn: QueryFunction<Awaited<ReturnType<typeof getPullStack>>> = ({ signal }) => getPullStack(owner,repo,number, { signal, ...requestOptions });





   return  { queryKey, queryFn, enabled: owner !== null && owner !== undefined && repo !== null && repo !== undefined && number !== null && number !== undefined, ...queryOptions} as UseQueryOptions<Awaited<ReturnType<typeof getPullStack>>, TError, TData> & { queryKey: DataTag<QueryKey, TData, TError> }
}

export type GetPullStackQueryResult = NonNullable<Awaited<ReturnType<typeof getPullStack>>>
export type GetPullStackQueryError = ErrorType<ErrorBody>


/**
 * Scope: read. A stack is the open pull requests linked by basing one on another's head branch, bottom first, each after the one it's based on. Empty when the pull request isn't stacked.
 * @summary List the open pull requests stacked with a pull request
 */
export function useGetPullStack<TData = Awaited<ReturnType<typeof getPullStack>>, TError = ErrorType<ErrorBody>>(
 owner: string,
    repo: string,
    number: number, options: { query:Partial<UseQueryOptions<Awaited<ReturnType<typeof getPullStack>>, TError, TData>> & Pick<
        DefinedInitialDataOptions<
          Awaited<ReturnType<typeof getPullStack>>,
          TError,
          Awaited<ReturnType<typeof getPullStack>>
        > , 'initialData'
      >, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  DefinedUseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: read. A stack is the open pull requests linked by basing one on another's head branch, bottom first, each after the one it's based on. Empty when the pull request isn't stacked.
 * @summary List the open pull requests stacked with a pull request
 */
export function useGetPullStack<TData = Awaited<ReturnType<typeof getPullStack>>, TError = ErrorType<ErrorBody>>(
 owner: string,
    repo: string,
    number: number, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof getPullStack>>, TError, TData>> & Pick<
        UndefinedInitialDataOptions<
          Awaited<ReturnType<typeof getPullStack>>,
          TError,
          Awaited<ReturnType<typeof getPullStack>>
        > , 'initialData'
      >, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: read. A stack is the open pull requests linked by basing one on another's head branch, bottom first, each after the one it's based on. Empty when the pull request isn't stacked.
 * @summary List the open pull requests stacked with a pull request
 */
export function useGetPullStack<TData = Awaited<ReturnType<typeof getPullStack>>, TError = ErrorType<ErrorBody>>(
 owner: string,
    repo: string,
    number: number, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof getPullStack>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: read. A stack is the open pull requests linked by basing one on another's head branch, bottom first, each after the one it's based on. Empty when the pull request isn't stacked.
 * @summary List the open pull requests stacked with a pull request
 */
export function useGetPullStack<TData = Awaited<ReturnType<typeof getPullStack>>, TError = ErrorType<ErrorBody>>(
 owner: string,
    repo: string,
    number: number, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof getPullStack>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
 ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> } {

  const queryOptions = getGetPullStackQueryOptions(owner,repo,number,options)

  const query = useQuery(queryOptions, queryClient) as  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> };

  return withQueryKey(query, queryOptions.queryKey);
}







export const getMergePullStackUrl = (owner: string,
    repo: string,
    number: number,) => {




  return `/api/repos/${encodeURIComponent(String(owner))}/${encodeURIComponent(String(repo))}/pulls/${encodeURIComponent(String(number))}/stack/merge`
}

/**
 * Scope: write. Squashes each pull request from the bottom of the stack up to this one into the bottom one's base, in order, and moves that branch once. Every pull request must pass the base's branch rules; any conflict or block merges none and returns 409.
 * @summary Merge a pull request and the ones it is stacked on
 */
export const mergePullStack = async (owner: string,
    repo: string,
    number: number,
    stackMergeRequest: StackMergeRequest, options?: Parameters<typeof orvalFetch>[1]): Promise<StackMergeResult> => {

    const getHeaders = (h?: NonNullable<RequestInit['headers']>): Record<string, string | readonly string[]> => {
    if (!h) return {};
    if (h instanceof Headers) return Object.fromEntries(h.entries());
    if (Symbol.iterator in h) {
      return Object.fromEntries(
        Array.from(h as Iterable<Iterable<string>>, (entry) => Array.from(entry) as [string, string]),
      );
    }
    const headers: Record<string, string | readonly string[]> = {};
    for (const [name, value] of Object.entries<string | readonly string[] | undefined>(h)) {
      if (value !== undefined) headers[name] = value;
    }
    return headers;
  };
return orvalFetch<StackMergeResult>(getMergePullStackUrl(owner,repo,number),
  {
    ...options,
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...getHeaders(options?.headers) },
    body: JSON.stringify(stackMergeRequest)
  }
);}





export const getMergePullStackMutationKey = () => ['mergePullStack'] as const;

export const getMergePullStackMutationOptions = <TError = ErrorType<ErrorBody>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof mergePullStack>>, TError,MergePullStackMutationVariables, TContext>, request?: SecondParameter<typeof orvalFetch>}
): UseMutationOptions<Awaited<ReturnType<typeof mergePullStack>>, TError,MergePullStackMutationVariables, TContext> => {

const mutationKey = getMergePullStackMutationKey();
const {mutation: mutationOptions, request: requestOptions} = options ?
      options.mutation && 'mutationKey' in options.mutation && options.mutation.mutationKey ?
      options
      : {...options, mutation: {...options.mutation, mutationKey}}
      : {mutation: { mutationKey, }, request: undefined};




      const mutationFn: MutationFunction<Awaited<ReturnType<typeof mergePullStack>>, MergePullStackMutationVariables> = (props) => {
          const {owner,repo,number,data} = props ?? {};

          return  mergePullStack(owner,repo,number,data,requestOptions)
        }






  return  { mutationFn, ...mutationOptions }}

    export type MergePullStackMutationResult = NonNullable<Awaited<ReturnType<typeof mergePullStack>>>
    export type MergePullStackMutationBody = StackMergeRequest
    export type MergePullStackMutationError = ErrorType<ErrorBody>
    export type MergePullStackMutationVariables = {owner: string;repo: string;number: number;data: StackMergeRequest}

    /**
 * Scope: write. Squashes each pull request from the bottom of the stack up to this one into the bottom one's base, in order, and moves that branch once. Every pull request must pass the base's branch rules; any conflict or block merges none and returns 409.
 * @summary Merge a pull request and the ones it is stacked on
 */
export const useMergePullStack = <TError = ErrorType<ErrorBody>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof mergePullStack>>, TError,MergePullStackMutationVariables, TContext>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient): UseMutationResult<
        Awaited<ReturnType<typeof mergePullStack>>,
        TError,
        MergePullStackMutationVariables,
        TContext
      > => {
      return useMutation(getMergePullStackMutationOptions(options), queryClient);
    }

export const getGetPullWorkspaceUrl = (owner: string,
    repo: string,
    number: number,) => {




  return `/api/repos/${encodeURIComponent(String(owner))}/${encodeURIComponent(String(repo))}/pulls/${encodeURIComponent(String(number))}/view`
}

/**
 * Scope: read.
 * @summary Read a pull request with rendered discussion, merge requirements, and checks
 */
export const getPullWorkspace = async (owner: string,
    repo: string,
    number: number, options?: Parameters<typeof orvalFetch>[1]): Promise<ItemWorkspace> => {

  return orvalFetch<ItemWorkspace>(getGetPullWorkspaceUrl(owner,repo,number),
  {
    ...options,
    method: 'GET'


  }
);}





export const getGetPullWorkspaceQueryKey = (owner: string,
    repo: string,
    number: number,) => {
    return [
    `/api/repos/${owner}/${repo}/pulls/${number}/view`
    ] as const;
    }


export const getGetPullWorkspaceQueryOptions = <TData = Awaited<ReturnType<typeof getPullWorkspace>>, TError = ErrorType<ErrorBody>>(owner: string,
    repo: string,
    number: number, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof getPullWorkspace>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
) => {

const {query: queryOptions, request: requestOptions} = options ?? {};

  const queryKey =  queryOptions?.queryKey ?? getGetPullWorkspaceQueryKey(owner,repo,number);



    const queryFn: QueryFunction<Awaited<ReturnType<typeof getPullWorkspace>>> = ({ signal }) => getPullWorkspace(owner,repo,number, { signal, ...requestOptions });





   return  { queryKey, queryFn, enabled: owner !== null && owner !== undefined && repo !== null && repo !== undefined && number !== null && number !== undefined, ...queryOptions} as UseQueryOptions<Awaited<ReturnType<typeof getPullWorkspace>>, TError, TData> & { queryKey: DataTag<QueryKey, TData, TError> }
}

export type GetPullWorkspaceQueryResult = NonNullable<Awaited<ReturnType<typeof getPullWorkspace>>>
export type GetPullWorkspaceQueryError = ErrorType<ErrorBody>


/**
 * Scope: read.
 * @summary Read a pull request with rendered discussion, merge requirements, and checks
 */
export function useGetPullWorkspace<TData = Awaited<ReturnType<typeof getPullWorkspace>>, TError = ErrorType<ErrorBody>>(
 owner: string,
    repo: string,
    number: number, options: { query:Partial<UseQueryOptions<Awaited<ReturnType<typeof getPullWorkspace>>, TError, TData>> & Pick<
        DefinedInitialDataOptions<
          Awaited<ReturnType<typeof getPullWorkspace>>,
          TError,
          Awaited<ReturnType<typeof getPullWorkspace>>
        > , 'initialData'
      >, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  DefinedUseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: read.
 * @summary Read a pull request with rendered discussion, merge requirements, and checks
 */
export function useGetPullWorkspace<TData = Awaited<ReturnType<typeof getPullWorkspace>>, TError = ErrorType<ErrorBody>>(
 owner: string,
    repo: string,
    number: number, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof getPullWorkspace>>, TError, TData>> & Pick<
        UndefinedInitialDataOptions<
          Awaited<ReturnType<typeof getPullWorkspace>>,
          TError,
          Awaited<ReturnType<typeof getPullWorkspace>>
        > , 'initialData'
      >, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: read.
 * @summary Read a pull request with rendered discussion, merge requirements, and checks
 */
export function useGetPullWorkspace<TData = Awaited<ReturnType<typeof getPullWorkspace>>, TError = ErrorType<ErrorBody>>(
 owner: string,
    repo: string,
    number: number, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof getPullWorkspace>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: read.
 * @summary Read a pull request with rendered discussion, merge requirements, and checks
 */
export function useGetPullWorkspace<TData = Awaited<ReturnType<typeof getPullWorkspace>>, TError = ErrorType<ErrorBody>>(
 owner: string,
    repo: string,
    number: number, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof getPullWorkspace>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
 ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> } {

  const queryOptions = getGetPullWorkspaceQueryOptions(owner,repo,number,options)

  const query = useQuery(queryOptions, queryClient) as  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> };

  return withQueryKey(query, queryOptions.queryKey);
}







export const getGetRepositoryRawFileUrl = (owner: string,
    repo: string,
    params?: GetRepositoryRawFileParams,) => {
  const normalizedParams = new URLSearchParams();

  Object.entries(params || {}).forEach(([key, value]) => {

    if (value !== undefined) {
      normalizedParams.append(key, value === null ? 'null' : String(value))
    }
  });

  const stringifiedParams = normalizedParams.toString();

  return stringifiedParams.length > 0 ? `/api/repos/${encodeURIComponent(String(owner))}/${encodeURIComponent(String(repo))}/raw?${stringifiedParams}` : `/api/repos/${encodeURIComponent(String(owner))}/${encodeURIComponent(String(repo))}/raw`
}

/**
 * Scope: read. Served with nosniff and a sandbox policy.
 * @summary Download the original file bytes
 */
export const getRepositoryRawFile = async (owner: string,
    repo: string,
    params?: GetRepositoryRawFileParams, options?: Parameters<typeof orvalFetch>[1]): Promise<Blob | string> => {

  return orvalFetch<Blob | string>(getGetRepositoryRawFileUrl(owner,repo,params),
  {
      responseType: 'blob',
    ...options,
    method: 'GET'


  }
);}





export const getGetRepositoryRawFileQueryKey = (owner: string,
    repo: string,
    params?: GetRepositoryRawFileParams,) => {
    return [
    `/api/repos/${owner}/${repo}/raw`, ...(params ? [params] : [])
    ] as const;
    }


export const getGetRepositoryRawFileQueryOptions = <TData = Awaited<ReturnType<typeof getRepositoryRawFile>>, TError = ErrorType<ErrorBody>>(owner: string,
    repo: string,
    params?: GetRepositoryRawFileParams, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof getRepositoryRawFile>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
) => {

const {query: queryOptions, request: requestOptions} = options ?? {};

  const queryKey =  queryOptions?.queryKey ?? getGetRepositoryRawFileQueryKey(owner,repo,params);



    const queryFn: QueryFunction<Awaited<ReturnType<typeof getRepositoryRawFile>>> = ({ signal }) => getRepositoryRawFile(owner,repo,params, { signal, ...requestOptions });





   return  { queryKey, queryFn, enabled: owner !== null && owner !== undefined && repo !== null && repo !== undefined, ...queryOptions} as UseQueryOptions<Awaited<ReturnType<typeof getRepositoryRawFile>>, TError, TData> & { queryKey: DataTag<QueryKey, TData, TError> }
}

export type GetRepositoryRawFileQueryResult = NonNullable<Awaited<ReturnType<typeof getRepositoryRawFile>>>
export type GetRepositoryRawFileQueryError = ErrorType<ErrorBody>


/**
 * Scope: read. Served with nosniff and a sandbox policy.
 * @summary Download the original file bytes
 */
export function useGetRepositoryRawFile<TData = Awaited<ReturnType<typeof getRepositoryRawFile>>, TError = ErrorType<ErrorBody>>(
 owner: string,
    repo: string,
    params: undefined |  GetRepositoryRawFileParams, options: { query:Partial<UseQueryOptions<Awaited<ReturnType<typeof getRepositoryRawFile>>, TError, TData>> & Pick<
        DefinedInitialDataOptions<
          Awaited<ReturnType<typeof getRepositoryRawFile>>,
          TError,
          Awaited<ReturnType<typeof getRepositoryRawFile>>
        > , 'initialData'
      >, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  DefinedUseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: read. Served with nosniff and a sandbox policy.
 * @summary Download the original file bytes
 */
export function useGetRepositoryRawFile<TData = Awaited<ReturnType<typeof getRepositoryRawFile>>, TError = ErrorType<ErrorBody>>(
 owner: string,
    repo: string,
    params?: GetRepositoryRawFileParams, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof getRepositoryRawFile>>, TError, TData>> & Pick<
        UndefinedInitialDataOptions<
          Awaited<ReturnType<typeof getRepositoryRawFile>>,
          TError,
          Awaited<ReturnType<typeof getRepositoryRawFile>>
        > , 'initialData'
      >, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: read. Served with nosniff and a sandbox policy.
 * @summary Download the original file bytes
 */
export function useGetRepositoryRawFile<TData = Awaited<ReturnType<typeof getRepositoryRawFile>>, TError = ErrorType<ErrorBody>>(
 owner: string,
    repo: string,
    params?: GetRepositoryRawFileParams, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof getRepositoryRawFile>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: read. Served with nosniff and a sandbox policy.
 * @summary Download the original file bytes
 */
export function useGetRepositoryRawFile<TData = Awaited<ReturnType<typeof getRepositoryRawFile>>, TError = ErrorType<ErrorBody>>(
 owner: string,
    repo: string,
    params?: GetRepositoryRawFileParams, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof getRepositoryRawFile>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
 ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> } {

  const queryOptions = getGetRepositoryRawFileQueryOptions(owner,repo,params,options)

  const query = useQuery(queryOptions, queryClient) as  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> };

  return withQueryKey(query, queryOptions.queryKey);
}







export const getListReleasesUrl = (owner: string,
    repo: string,) => {




  return `/api/repos/${encodeURIComponent(String(owner))}/${encodeURIComponent(String(repo))}/releases`
}

/**
 * Scope: read. Drafts are listed only with write access.
 * @summary List releases
 */
export const listReleases = async (owner: string,
    repo: string, options?: Parameters<typeof orvalFetch>[1]): Promise<Release[]> => {

  return orvalFetch<Release[]>(getListReleasesUrl(owner,repo),
  {
    ...options,
    method: 'GET'


  }
);}





export const getListReleasesQueryKey = (owner: string,
    repo: string,) => {
    return [
    `/api/repos/${owner}/${repo}/releases`
    ] as const;
    }


export const getListReleasesQueryOptions = <TData = Awaited<ReturnType<typeof listReleases>>, TError = ErrorType<ErrorBody>>(owner: string,
    repo: string, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof listReleases>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
) => {

const {query: queryOptions, request: requestOptions} = options ?? {};

  const queryKey =  queryOptions?.queryKey ?? getListReleasesQueryKey(owner,repo);



    const queryFn: QueryFunction<Awaited<ReturnType<typeof listReleases>>> = ({ signal }) => listReleases(owner,repo, { signal, ...requestOptions });





   return  { queryKey, queryFn, enabled: owner !== null && owner !== undefined && repo !== null && repo !== undefined, ...queryOptions} as UseQueryOptions<Awaited<ReturnType<typeof listReleases>>, TError, TData> & { queryKey: DataTag<QueryKey, TData, TError> }
}

export type ListReleasesQueryResult = NonNullable<Awaited<ReturnType<typeof listReleases>>>
export type ListReleasesQueryError = ErrorType<ErrorBody>


/**
 * Scope: read. Drafts are listed only with write access.
 * @summary List releases
 */
export function useListReleases<TData = Awaited<ReturnType<typeof listReleases>>, TError = ErrorType<ErrorBody>>(
 owner: string,
    repo: string, options: { query:Partial<UseQueryOptions<Awaited<ReturnType<typeof listReleases>>, TError, TData>> & Pick<
        DefinedInitialDataOptions<
          Awaited<ReturnType<typeof listReleases>>,
          TError,
          Awaited<ReturnType<typeof listReleases>>
        > , 'initialData'
      >, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  DefinedUseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: read. Drafts are listed only with write access.
 * @summary List releases
 */
export function useListReleases<TData = Awaited<ReturnType<typeof listReleases>>, TError = ErrorType<ErrorBody>>(
 owner: string,
    repo: string, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof listReleases>>, TError, TData>> & Pick<
        UndefinedInitialDataOptions<
          Awaited<ReturnType<typeof listReleases>>,
          TError,
          Awaited<ReturnType<typeof listReleases>>
        > , 'initialData'
      >, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: read. Drafts are listed only with write access.
 * @summary List releases
 */
export function useListReleases<TData = Awaited<ReturnType<typeof listReleases>>, TError = ErrorType<ErrorBody>>(
 owner: string,
    repo: string, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof listReleases>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: read. Drafts are listed only with write access.
 * @summary List releases
 */
export function useListReleases<TData = Awaited<ReturnType<typeof listReleases>>, TError = ErrorType<ErrorBody>>(
 owner: string,
    repo: string, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof listReleases>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
 ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> } {

  const queryOptions = getListReleasesQueryOptions(owner,repo,options)

  const query = useQuery(queryOptions, queryClient) as  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> };

  return withQueryKey(query, queryOptions.queryKey);
}







export const getCreateReleaseUrl = (owner: string,
    repo: string,) => {




  return `/api/repos/${encodeURIComponent(String(owner))}/${encodeURIComponent(String(repo))}/releases`
}

/**
 * Scope: write. Publishing creates the tag at target if it doesn't exist; an existing tag is never moved, so target must match it. actions lists the Actions runs it queued.
 * @summary Create a release
 */
export const createRelease = async (owner: string,
    repo: string,
    createReleaseRequest: CreateReleaseRequest, options?: Parameters<typeof orvalFetch>[1]): Promise<ReleaseWrite> => {

    const getHeaders = (h?: NonNullable<RequestInit['headers']>): Record<string, string | readonly string[]> => {
    if (!h) return {};
    if (h instanceof Headers) return Object.fromEntries(h.entries());
    if (Symbol.iterator in h) {
      return Object.fromEntries(
        Array.from(h as Iterable<Iterable<string>>, (entry) => Array.from(entry) as [string, string]),
      );
    }
    const headers: Record<string, string | readonly string[]> = {};
    for (const [name, value] of Object.entries<string | readonly string[] | undefined>(h)) {
      if (value !== undefined) headers[name] = value;
    }
    return headers;
  };
return orvalFetch<ReleaseWrite>(getCreateReleaseUrl(owner,repo),
  {
    ...options,
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...getHeaders(options?.headers) },
    body: JSON.stringify(createReleaseRequest)
  }
);}





export const getCreateReleaseMutationKey = () => ['createRelease'] as const;

export const getCreateReleaseMutationOptions = <TError = ErrorType<ErrorBody>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof createRelease>>, TError,CreateReleaseMutationVariables, TContext>, request?: SecondParameter<typeof orvalFetch>}
): UseMutationOptions<Awaited<ReturnType<typeof createRelease>>, TError,CreateReleaseMutationVariables, TContext> => {

const mutationKey = getCreateReleaseMutationKey();
const {mutation: mutationOptions, request: requestOptions} = options ?
      options.mutation && 'mutationKey' in options.mutation && options.mutation.mutationKey ?
      options
      : {...options, mutation: {...options.mutation, mutationKey}}
      : {mutation: { mutationKey, }, request: undefined};




      const mutationFn: MutationFunction<Awaited<ReturnType<typeof createRelease>>, CreateReleaseMutationVariables> = (props) => {
          const {owner,repo,data} = props ?? {};

          return  createRelease(owner,repo,data,requestOptions)
        }






  return  { mutationFn, ...mutationOptions }}

    export type CreateReleaseMutationResult = NonNullable<Awaited<ReturnType<typeof createRelease>>>
    export type CreateReleaseMutationBody = CreateReleaseRequest
    export type CreateReleaseMutationError = ErrorType<ErrorBody>
    export type CreateReleaseMutationVariables = {owner: string;repo: string;data: CreateReleaseRequest}

    /**
 * Scope: write. Publishing creates the tag at target if it doesn't exist; an existing tag is never moved, so target must match it. actions lists the Actions runs it queued.
 * @summary Create a release
 */
export const useCreateRelease = <TError = ErrorType<ErrorBody>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof createRelease>>, TError,CreateReleaseMutationVariables, TContext>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient): UseMutationResult<
        Awaited<ReturnType<typeof createRelease>>,
        TError,
        CreateReleaseMutationVariables,
        TContext
      > => {
      return useMutation(getCreateReleaseMutationOptions(options), queryClient);
    }

export const getGetLatestReleaseUrl = (owner: string,
    repo: string,) => {




  return `/api/repos/${encodeURIComponent(String(owner))}/${encodeURIComponent(String(repo))}/releases/latest`
}

/**
 * Scope: read.
 * @summary The most recently published release that isn't a prerelease
 */
export const getLatestRelease = async (owner: string,
    repo: string, options?: Parameters<typeof orvalFetch>[1]): Promise<Release> => {

  return orvalFetch<Release>(getGetLatestReleaseUrl(owner,repo),
  {
    ...options,
    method: 'GET'


  }
);}





export const getGetLatestReleaseQueryKey = (owner: string,
    repo: string,) => {
    return [
    `/api/repos/${owner}/${repo}/releases/latest`
    ] as const;
    }


export const getGetLatestReleaseQueryOptions = <TData = Awaited<ReturnType<typeof getLatestRelease>>, TError = ErrorType<ErrorBody>>(owner: string,
    repo: string, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof getLatestRelease>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
) => {

const {query: queryOptions, request: requestOptions} = options ?? {};

  const queryKey =  queryOptions?.queryKey ?? getGetLatestReleaseQueryKey(owner,repo);



    const queryFn: QueryFunction<Awaited<ReturnType<typeof getLatestRelease>>> = ({ signal }) => getLatestRelease(owner,repo, { signal, ...requestOptions });





   return  { queryKey, queryFn, enabled: owner !== null && owner !== undefined && repo !== null && repo !== undefined, ...queryOptions} as UseQueryOptions<Awaited<ReturnType<typeof getLatestRelease>>, TError, TData> & { queryKey: DataTag<QueryKey, TData, TError> }
}

export type GetLatestReleaseQueryResult = NonNullable<Awaited<ReturnType<typeof getLatestRelease>>>
export type GetLatestReleaseQueryError = ErrorType<ErrorBody>


/**
 * Scope: read.
 * @summary The most recently published release that isn't a prerelease
 */
export function useGetLatestRelease<TData = Awaited<ReturnType<typeof getLatestRelease>>, TError = ErrorType<ErrorBody>>(
 owner: string,
    repo: string, options: { query:Partial<UseQueryOptions<Awaited<ReturnType<typeof getLatestRelease>>, TError, TData>> & Pick<
        DefinedInitialDataOptions<
          Awaited<ReturnType<typeof getLatestRelease>>,
          TError,
          Awaited<ReturnType<typeof getLatestRelease>>
        > , 'initialData'
      >, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  DefinedUseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: read.
 * @summary The most recently published release that isn't a prerelease
 */
export function useGetLatestRelease<TData = Awaited<ReturnType<typeof getLatestRelease>>, TError = ErrorType<ErrorBody>>(
 owner: string,
    repo: string, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof getLatestRelease>>, TError, TData>> & Pick<
        UndefinedInitialDataOptions<
          Awaited<ReturnType<typeof getLatestRelease>>,
          TError,
          Awaited<ReturnType<typeof getLatestRelease>>
        > , 'initialData'
      >, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: read.
 * @summary The most recently published release that isn't a prerelease
 */
export function useGetLatestRelease<TData = Awaited<ReturnType<typeof getLatestRelease>>, TError = ErrorType<ErrorBody>>(
 owner: string,
    repo: string, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof getLatestRelease>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: read.
 * @summary The most recently published release that isn't a prerelease
 */
export function useGetLatestRelease<TData = Awaited<ReturnType<typeof getLatestRelease>>, TError = ErrorType<ErrorBody>>(
 owner: string,
    repo: string, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof getLatestRelease>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
 ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> } {

  const queryOptions = getGetLatestReleaseQueryOptions(owner,repo,options)

  const query = useQuery(queryOptions, queryClient) as  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> };

  return withQueryKey(query, queryOptions.queryKey);
}







export const getPreviewReleaseNotesUrl = (owner: string,
    repo: string,
    params?: PreviewReleaseNotesParams,) => {
  const normalizedParams = new URLSearchParams();

  Object.entries(params || {}).forEach(([key, value]) => {

    if (value !== undefined) {
      normalizedParams.append(key, value === null ? 'null' : String(value))
    }
  });

  const stringifiedParams = normalizedParams.toString();

  return stringifiedParams.length > 0 ? `/api/repos/${encodeURIComponent(String(owner))}/${encodeURIComponent(String(repo))}/releases/notes?${stringifiedParams}` : `/api/repos/${encodeURIComponent(String(owner))}/${encodeURIComponent(String(repo))}/releases/notes`
}

/**
 * Scope: read.
 * @summary Preview generated release notes
 */
export const previewReleaseNotes = async (owner: string,
    repo: string,
    params?: PreviewReleaseNotesParams, options?: Parameters<typeof orvalFetch>[1]): Promise<ReleaseNotes> => {

  return orvalFetch<ReleaseNotes>(getPreviewReleaseNotesUrl(owner,repo,params),
  {
    ...options,
    method: 'GET'


  }
);}





export const getPreviewReleaseNotesMutationKey = () => ['previewReleaseNotes'] as const;

export const getPreviewReleaseNotesMutationOptions = <TError = ErrorType<ErrorBody>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof previewReleaseNotes>>, TError,PreviewReleaseNotesMutationVariables, TContext>, request?: SecondParameter<typeof orvalFetch>}
): UseMutationOptions<Awaited<ReturnType<typeof previewReleaseNotes>>, TError,PreviewReleaseNotesMutationVariables, TContext> => {

const mutationKey = getPreviewReleaseNotesMutationKey();
const {mutation: mutationOptions, request: requestOptions} = options ?
      options.mutation && 'mutationKey' in options.mutation && options.mutation.mutationKey ?
      options
      : {...options, mutation: {...options.mutation, mutationKey}}
      : {mutation: { mutationKey, }, request: undefined};




      const mutationFn: MutationFunction<Awaited<ReturnType<typeof previewReleaseNotes>>, PreviewReleaseNotesMutationVariables> = (props) => {
          const {owner,repo,params} = props ?? {};

          return  previewReleaseNotes(owner,repo,params,requestOptions)
        }






  return  { mutationFn, ...mutationOptions }}

    export type PreviewReleaseNotesMutationResult = NonNullable<Awaited<ReturnType<typeof previewReleaseNotes>>>

    export type PreviewReleaseNotesMutationError = ErrorType<ErrorBody>
    export type PreviewReleaseNotesMutationVariables = {owner: string;repo: string;params?: PreviewReleaseNotesParams}

    /**
 * Scope: read.
 * @summary Preview generated release notes
 */
export const usePreviewReleaseNotes = <TError = ErrorType<ErrorBody>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof previewReleaseNotes>>, TError,PreviewReleaseNotesMutationVariables, TContext>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient): UseMutationResult<
        Awaited<ReturnType<typeof previewReleaseNotes>>,
        TError,
        PreviewReleaseNotesMutationVariables,
        TContext
      > => {
      return useMutation(getPreviewReleaseNotesMutationOptions(options), queryClient);
    }

export const getGetReleaseByTagUrl = (owner: string,
    repo: string,
    tag: string,) => {




  return `/api/repos/${encodeURIComponent(String(owner))}/${encodeURIComponent(String(repo))}/releases/tags/${encodeURIComponent(String(tag))}`
}

/**
 * Scope: read. The tag may contain slashes.
 * @summary Get a release by tag
 */
export const getReleaseByTag = async (owner: string,
    repo: string,
    tag: string, options?: Parameters<typeof orvalFetch>[1]): Promise<Release> => {

  return orvalFetch<Release>(getGetReleaseByTagUrl(owner,repo,tag),
  {
    ...options,
    method: 'GET'


  }
);}





export const getGetReleaseByTagQueryKey = (owner: string,
    repo: string,
    tag: string,) => {
    return [
    `/api/repos/${owner}/${repo}/releases/tags/${tag}`
    ] as const;
    }


export const getGetReleaseByTagQueryOptions = <TData = Awaited<ReturnType<typeof getReleaseByTag>>, TError = ErrorType<unknown>>(owner: string,
    repo: string,
    tag: string, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof getReleaseByTag>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
) => {

const {query: queryOptions, request: requestOptions} = options ?? {};

  const queryKey =  queryOptions?.queryKey ?? getGetReleaseByTagQueryKey(owner,repo,tag);



    const queryFn: QueryFunction<Awaited<ReturnType<typeof getReleaseByTag>>> = ({ signal }) => getReleaseByTag(owner,repo,tag, { signal, ...requestOptions });





   return  { queryKey, queryFn, enabled: owner !== null && owner !== undefined && repo !== null && repo !== undefined && tag !== null && tag !== undefined, ...queryOptions} as UseQueryOptions<Awaited<ReturnType<typeof getReleaseByTag>>, TError, TData> & { queryKey: DataTag<QueryKey, TData, TError> }
}

export type GetReleaseByTagQueryResult = NonNullable<Awaited<ReturnType<typeof getReleaseByTag>>>
export type GetReleaseByTagQueryError = ErrorType<unknown>


/**
 * Scope: read. The tag may contain slashes.
 * @summary Get a release by tag
 */
export function useGetReleaseByTag<TData = Awaited<ReturnType<typeof getReleaseByTag>>, TError = ErrorType<unknown>>(
 owner: string,
    repo: string,
    tag: string, options: { query:Partial<UseQueryOptions<Awaited<ReturnType<typeof getReleaseByTag>>, TError, TData>> & Pick<
        DefinedInitialDataOptions<
          Awaited<ReturnType<typeof getReleaseByTag>>,
          TError,
          Awaited<ReturnType<typeof getReleaseByTag>>
        > , 'initialData'
      >, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  DefinedUseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: read. The tag may contain slashes.
 * @summary Get a release by tag
 */
export function useGetReleaseByTag<TData = Awaited<ReturnType<typeof getReleaseByTag>>, TError = ErrorType<unknown>>(
 owner: string,
    repo: string,
    tag: string, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof getReleaseByTag>>, TError, TData>> & Pick<
        UndefinedInitialDataOptions<
          Awaited<ReturnType<typeof getReleaseByTag>>,
          TError,
          Awaited<ReturnType<typeof getReleaseByTag>>
        > , 'initialData'
      >, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: read. The tag may contain slashes.
 * @summary Get a release by tag
 */
export function useGetReleaseByTag<TData = Awaited<ReturnType<typeof getReleaseByTag>>, TError = ErrorType<unknown>>(
 owner: string,
    repo: string,
    tag: string, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof getReleaseByTag>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: read. The tag may contain slashes.
 * @summary Get a release by tag
 */
export function useGetReleaseByTag<TData = Awaited<ReturnType<typeof getReleaseByTag>>, TError = ErrorType<unknown>>(
 owner: string,
    repo: string,
    tag: string, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof getReleaseByTag>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
 ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> } {

  const queryOptions = getGetReleaseByTagQueryOptions(owner,repo,tag,options)

  const query = useQuery(queryOptions, queryClient) as  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> };

  return withQueryKey(query, queryOptions.queryKey);
}







export const getDeleteReleaseUrl = (owner: string,
    repo: string,
    id: number,
    params?: DeleteReleaseParams,) => {
  const normalizedParams = new URLSearchParams();

  Object.entries(params || {}).forEach(([key, value]) => {

    if (value !== undefined) {
      normalizedParams.append(key, value === null ? 'null' : String(value))
    }
  });

  const stringifiedParams = normalizedParams.toString();

  return stringifiedParams.length > 0 ? `/api/repos/${encodeURIComponent(String(owner))}/${encodeURIComponent(String(repo))}/releases/${encodeURIComponent(String(id))}?${stringifiedParams}` : `/api/repos/${encodeURIComponent(String(owner))}/${encodeURIComponent(String(repo))}/releases/${encodeURIComponent(String(id))}`
}

/**
 * Scope: write.
 * @summary Delete a release and its assets
 */
export const deleteRelease = async (owner: string,
    repo: string,
    id: number,
    params?: DeleteReleaseParams, options?: Parameters<typeof orvalFetch>[1]): Promise<ReleaseDeleted> => {

  return orvalFetch<ReleaseDeleted>(getDeleteReleaseUrl(owner,repo,id,params),
  {
    ...options,
    method: 'DELETE'


  }
);}





export const getDeleteReleaseMutationKey = () => ['deleteRelease'] as const;

export const getDeleteReleaseMutationOptions = <TError = ErrorType<ErrorBody>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof deleteRelease>>, TError,DeleteReleaseMutationVariables, TContext>, request?: SecondParameter<typeof orvalFetch>}
): UseMutationOptions<Awaited<ReturnType<typeof deleteRelease>>, TError,DeleteReleaseMutationVariables, TContext> => {

const mutationKey = getDeleteReleaseMutationKey();
const {mutation: mutationOptions, request: requestOptions} = options ?
      options.mutation && 'mutationKey' in options.mutation && options.mutation.mutationKey ?
      options
      : {...options, mutation: {...options.mutation, mutationKey}}
      : {mutation: { mutationKey, }, request: undefined};




      const mutationFn: MutationFunction<Awaited<ReturnType<typeof deleteRelease>>, DeleteReleaseMutationVariables> = (props) => {
          const {owner,repo,id,params} = props ?? {};

          return  deleteRelease(owner,repo,id,params,requestOptions)
        }






  return  { mutationFn, ...mutationOptions }}

    export type DeleteReleaseMutationResult = NonNullable<Awaited<ReturnType<typeof deleteRelease>>>

    export type DeleteReleaseMutationError = ErrorType<ErrorBody>
    export type DeleteReleaseMutationVariables = {owner: string;repo: string;id: number;params?: DeleteReleaseParams}

    /**
 * Scope: write.
 * @summary Delete a release and its assets
 */
export const useDeleteRelease = <TError = ErrorType<ErrorBody>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof deleteRelease>>, TError,DeleteReleaseMutationVariables, TContext>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient): UseMutationResult<
        Awaited<ReturnType<typeof deleteRelease>>,
        TError,
        DeleteReleaseMutationVariables,
        TContext
      > => {
      return useMutation(getDeleteReleaseMutationOptions(options), queryClient);
    }

export const getGetReleaseUrl = (owner: string,
    repo: string,
    id: number,) => {




  return `/api/repos/${encodeURIComponent(String(owner))}/${encodeURIComponent(String(repo))}/releases/${encodeURIComponent(String(id))}`
}

/**
 * Scope: read.
 * @summary Get a release
 */
export const getRelease = async (owner: string,
    repo: string,
    id: number, options?: Parameters<typeof orvalFetch>[1]): Promise<Release> => {

  return orvalFetch<Release>(getGetReleaseUrl(owner,repo,id),
  {
    ...options,
    method: 'GET'


  }
);}





export const getGetReleaseQueryKey = (owner: string,
    repo: string,
    id: number,) => {
    return [
    `/api/repos/${owner}/${repo}/releases/${id}`
    ] as const;
    }


export const getGetReleaseQueryOptions = <TData = Awaited<ReturnType<typeof getRelease>>, TError = ErrorType<ErrorBody>>(owner: string,
    repo: string,
    id: number, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof getRelease>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
) => {

const {query: queryOptions, request: requestOptions} = options ?? {};

  const queryKey =  queryOptions?.queryKey ?? getGetReleaseQueryKey(owner,repo,id);



    const queryFn: QueryFunction<Awaited<ReturnType<typeof getRelease>>> = ({ signal }) => getRelease(owner,repo,id, { signal, ...requestOptions });





   return  { queryKey, queryFn, enabled: owner !== null && owner !== undefined && repo !== null && repo !== undefined && id !== null && id !== undefined, ...queryOptions} as UseQueryOptions<Awaited<ReturnType<typeof getRelease>>, TError, TData> & { queryKey: DataTag<QueryKey, TData, TError> }
}

export type GetReleaseQueryResult = NonNullable<Awaited<ReturnType<typeof getRelease>>>
export type GetReleaseQueryError = ErrorType<ErrorBody>


/**
 * Scope: read.
 * @summary Get a release
 */
export function useGetRelease<TData = Awaited<ReturnType<typeof getRelease>>, TError = ErrorType<ErrorBody>>(
 owner: string,
    repo: string,
    id: number, options: { query:Partial<UseQueryOptions<Awaited<ReturnType<typeof getRelease>>, TError, TData>> & Pick<
        DefinedInitialDataOptions<
          Awaited<ReturnType<typeof getRelease>>,
          TError,
          Awaited<ReturnType<typeof getRelease>>
        > , 'initialData'
      >, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  DefinedUseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: read.
 * @summary Get a release
 */
export function useGetRelease<TData = Awaited<ReturnType<typeof getRelease>>, TError = ErrorType<ErrorBody>>(
 owner: string,
    repo: string,
    id: number, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof getRelease>>, TError, TData>> & Pick<
        UndefinedInitialDataOptions<
          Awaited<ReturnType<typeof getRelease>>,
          TError,
          Awaited<ReturnType<typeof getRelease>>
        > , 'initialData'
      >, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: read.
 * @summary Get a release
 */
export function useGetRelease<TData = Awaited<ReturnType<typeof getRelease>>, TError = ErrorType<ErrorBody>>(
 owner: string,
    repo: string,
    id: number, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof getRelease>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: read.
 * @summary Get a release
 */
export function useGetRelease<TData = Awaited<ReturnType<typeof getRelease>>, TError = ErrorType<ErrorBody>>(
 owner: string,
    repo: string,
    id: number, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof getRelease>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
 ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> } {

  const queryOptions = getGetReleaseQueryOptions(owner,repo,id,options)

  const query = useQuery(queryOptions, queryClient) as  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> };

  return withQueryKey(query, queryOptions.queryKey);
}







export const getEditReleaseUrl = (owner: string,
    repo: string,
    id: number,) => {




  return `/api/repos/${encodeURIComponent(String(owner))}/${encodeURIComponent(String(repo))}/releases/${encodeURIComponent(String(id))}`
}

/**
 * Scope: write. draft: false publishes it.
 * @summary Edit or publish a release
 */
export const editRelease = async (owner: string,
    repo: string,
    id: number,
    editReleaseRequest: EditReleaseRequest, options?: Parameters<typeof orvalFetch>[1]): Promise<ReleaseWrite> => {

    const getHeaders = (h?: NonNullable<RequestInit['headers']>): Record<string, string | readonly string[]> => {
    if (!h) return {};
    if (h instanceof Headers) return Object.fromEntries(h.entries());
    if (Symbol.iterator in h) {
      return Object.fromEntries(
        Array.from(h as Iterable<Iterable<string>>, (entry) => Array.from(entry) as [string, string]),
      );
    }
    const headers: Record<string, string | readonly string[]> = {};
    for (const [name, value] of Object.entries<string | readonly string[] | undefined>(h)) {
      if (value !== undefined) headers[name] = value;
    }
    return headers;
  };
return orvalFetch<ReleaseWrite>(getEditReleaseUrl(owner,repo,id),
  {
    ...options,
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', ...getHeaders(options?.headers) },
    body: JSON.stringify(editReleaseRequest)
  }
);}





export const getEditReleaseMutationKey = () => ['editRelease'] as const;

export const getEditReleaseMutationOptions = <TError = ErrorType<ErrorBody>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof editRelease>>, TError,EditReleaseMutationVariables, TContext>, request?: SecondParameter<typeof orvalFetch>}
): UseMutationOptions<Awaited<ReturnType<typeof editRelease>>, TError,EditReleaseMutationVariables, TContext> => {

const mutationKey = getEditReleaseMutationKey();
const {mutation: mutationOptions, request: requestOptions} = options ?
      options.mutation && 'mutationKey' in options.mutation && options.mutation.mutationKey ?
      options
      : {...options, mutation: {...options.mutation, mutationKey}}
      : {mutation: { mutationKey, }, request: undefined};




      const mutationFn: MutationFunction<Awaited<ReturnType<typeof editRelease>>, EditReleaseMutationVariables> = (props) => {
          const {owner,repo,id,data} = props ?? {};

          return  editRelease(owner,repo,id,data,requestOptions)
        }






  return  { mutationFn, ...mutationOptions }}

    export type EditReleaseMutationResult = NonNullable<Awaited<ReturnType<typeof editRelease>>>
    export type EditReleaseMutationBody = EditReleaseRequest
    export type EditReleaseMutationError = ErrorType<ErrorBody>
    export type EditReleaseMutationVariables = {owner: string;repo: string;id: number;data: EditReleaseRequest}

    /**
 * Scope: write. draft: false publishes it.
 * @summary Edit or publish a release
 */
export const useEditRelease = <TError = ErrorType<ErrorBody>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof editRelease>>, TError,EditReleaseMutationVariables, TContext>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient): UseMutationResult<
        Awaited<ReturnType<typeof editRelease>>,
        TError,
        EditReleaseMutationVariables,
        TContext
      > => {
      return useMutation(getEditReleaseMutationOptions(options), queryClient);
    }

export const getUploadAssetUrl = (owner: string,
    repo: string,
    id: number,
    params: UploadAssetParams,) => {
  const normalizedParams = new URLSearchParams();

  Object.entries(params || {}).forEach(([key, value]) => {

    if (value !== undefined) {
      normalizedParams.append(key, value === null ? 'null' : String(value))
    }
  });

  const stringifiedParams = normalizedParams.toString();

  return stringifiedParams.length > 0 ? `/api/repos/${encodeURIComponent(String(owner))}/${encodeURIComponent(String(repo))}/releases/${encodeURIComponent(String(id))}/assets?${stringifiedParams}` : `/api/repos/${encodeURIComponent(String(owner))}/${encodeURIComponent(String(repo))}/releases/${encodeURIComponent(String(id))}/assets`
}

/**
 * Scope: write. The request body is the file; its Content-Type is stored with it.
 * @summary Upload an asset
 */
export const uploadAsset = async (owner: string,
    repo: string,
    id: number,
    uploadAssetBody: Blob,
    params: UploadAssetParams, options?: Parameters<typeof orvalFetch>[1]): Promise<AssetWrite> => {

    const getHeaders = (h?: NonNullable<RequestInit['headers']>): Record<string, string | readonly string[]> => {
    if (!h) return {};
    if (h instanceof Headers) return Object.fromEntries(h.entries());
    if (Symbol.iterator in h) {
      return Object.fromEntries(
        Array.from(h as Iterable<Iterable<string>>, (entry) => Array.from(entry) as [string, string]),
      );
    }
    const headers: Record<string, string | readonly string[]> = {};
    for (const [name, value] of Object.entries<string | readonly string[] | undefined>(h)) {
      if (value !== undefined) headers[name] = value;
    }
    return headers;
  };
return orvalFetch<AssetWrite>(getUploadAssetUrl(owner,repo,id,params),
  {
    ...options,
    method: 'POST',
    headers: { 'Content-Type': 'application/octet-stream', ...getHeaders(options?.headers) },
    body: uploadAssetBody
  }
);}





export const getUploadAssetMutationKey = () => ['uploadAsset'] as const;

export const getUploadAssetMutationOptions = <TError = ErrorType<ErrorBody>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof uploadAsset>>, TError,UploadAssetMutationVariables, TContext>, request?: SecondParameter<typeof orvalFetch>}
): UseMutationOptions<Awaited<ReturnType<typeof uploadAsset>>, TError,UploadAssetMutationVariables, TContext> => {

const mutationKey = getUploadAssetMutationKey();
const {mutation: mutationOptions, request: requestOptions} = options ?
      options.mutation && 'mutationKey' in options.mutation && options.mutation.mutationKey ?
      options
      : {...options, mutation: {...options.mutation, mutationKey}}
      : {mutation: { mutationKey, }, request: undefined};




      const mutationFn: MutationFunction<Awaited<ReturnType<typeof uploadAsset>>, UploadAssetMutationVariables> = (props) => {
          const {owner,repo,id,data,params} = props ?? {};

          return  uploadAsset(owner,repo,id,data,params,requestOptions)
        }






  return  { mutationFn, ...mutationOptions }}

    export type UploadAssetMutationResult = NonNullable<Awaited<ReturnType<typeof uploadAsset>>>
    export type UploadAssetMutationBody = Blob
    export type UploadAssetMutationError = ErrorType<ErrorBody>
    export type UploadAssetMutationVariables = {owner: string;repo: string;id: number;data: Blob;params: UploadAssetParams}

    /**
 * Scope: write. The request body is the file; its Content-Type is stored with it.
 * @summary Upload an asset
 */
export const useUploadAsset = <TError = ErrorType<ErrorBody>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof uploadAsset>>, TError,UploadAssetMutationVariables, TContext>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient): UseMutationResult<
        Awaited<ReturnType<typeof uploadAsset>>,
        TError,
        UploadAssetMutationVariables,
        TContext
      > => {
      return useMutation(getUploadAssetMutationOptions(options), queryClient);
    }

export const getDeleteAssetUrl = (owner: string,
    repo: string,
    id: number,
    name: string,) => {




  return `/api/repos/${encodeURIComponent(String(owner))}/${encodeURIComponent(String(repo))}/releases/${encodeURIComponent(String(id))}/assets/${encodeURIComponent(String(name))}`
}

/**
 * Scope: write.
 * @summary Delete an asset
 */
export const deleteAsset = async (owner: string,
    repo: string,
    id: number,
    name: string, options?: Parameters<typeof orvalFetch>[1]): Promise<DeletedWithEvent> => {

  return orvalFetch<DeletedWithEvent>(getDeleteAssetUrl(owner,repo,id,name),
  {
    ...options,
    method: 'DELETE'


  }
);}





export const getDeleteAssetMutationKey = () => ['deleteAsset'] as const;

export const getDeleteAssetMutationOptions = <TError = ErrorType<ErrorBody>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof deleteAsset>>, TError,DeleteAssetMutationVariables, TContext>, request?: SecondParameter<typeof orvalFetch>}
): UseMutationOptions<Awaited<ReturnType<typeof deleteAsset>>, TError,DeleteAssetMutationVariables, TContext> => {

const mutationKey = getDeleteAssetMutationKey();
const {mutation: mutationOptions, request: requestOptions} = options ?
      options.mutation && 'mutationKey' in options.mutation && options.mutation.mutationKey ?
      options
      : {...options, mutation: {...options.mutation, mutationKey}}
      : {mutation: { mutationKey, }, request: undefined};




      const mutationFn: MutationFunction<Awaited<ReturnType<typeof deleteAsset>>, DeleteAssetMutationVariables> = (props) => {
          const {owner,repo,id,name} = props ?? {};

          return  deleteAsset(owner,repo,id,name,requestOptions)
        }






  return  { mutationFn, ...mutationOptions }}

    export type DeleteAssetMutationResult = NonNullable<Awaited<ReturnType<typeof deleteAsset>>>

    export type DeleteAssetMutationError = ErrorType<ErrorBody>
    export type DeleteAssetMutationVariables = {owner: string;repo: string;id: number;name: string}

    /**
 * Scope: write.
 * @summary Delete an asset
 */
export const useDeleteAsset = <TError = ErrorType<ErrorBody>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof deleteAsset>>, TError,DeleteAssetMutationVariables, TContext>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient): UseMutationResult<
        Awaited<ReturnType<typeof deleteAsset>>,
        TError,
        DeleteAssetMutationVariables,
        TContext
      > => {
      return useMutation(getDeleteAssetMutationOptions(options), queryClient);
    }

export const getDownloadAssetUrl = (owner: string,
    repo: string,
    id: number,
    name: string,) => {




  return `/api/repos/${encodeURIComponent(String(owner))}/${encodeURIComponent(String(repo))}/releases/${encodeURIComponent(String(id))}/assets/${encodeURIComponent(String(name))}`
}

/**
 * Scope: read. Supports range requests.
 * @summary Download an asset
 */
export const downloadAsset = async (owner: string,
    repo: string,
    id: number,
    name: string, options?: Parameters<typeof orvalFetch>[1]): Promise<Blob> => {

  return orvalFetch<Blob>(getDownloadAssetUrl(owner,repo,id,name),
  {
      responseType: 'blob',
    ...options,
    method: 'GET'


  }
);}





export const getDownloadAssetQueryKey = (owner: string,
    repo: string,
    id: number,
    name: string,) => {
    return [
    `/api/repos/${owner}/${repo}/releases/${id}/assets/${name}`
    ] as const;
    }


export const getDownloadAssetQueryOptions = <TData = Awaited<ReturnType<typeof downloadAsset>>, TError = ErrorType<ErrorBody>>(owner: string,
    repo: string,
    id: number,
    name: string, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof downloadAsset>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
) => {

const {query: queryOptions, request: requestOptions} = options ?? {};

  const queryKey =  queryOptions?.queryKey ?? getDownloadAssetQueryKey(owner,repo,id,name);



    const queryFn: QueryFunction<Awaited<ReturnType<typeof downloadAsset>>> = ({ signal }) => downloadAsset(owner,repo,id,name, { signal, ...requestOptions });





   return  { queryKey, queryFn, enabled: owner !== null && owner !== undefined && repo !== null && repo !== undefined && id !== null && id !== undefined && name !== null && name !== undefined, ...queryOptions} as UseQueryOptions<Awaited<ReturnType<typeof downloadAsset>>, TError, TData> & { queryKey: DataTag<QueryKey, TData, TError> }
}

export type DownloadAssetQueryResult = NonNullable<Awaited<ReturnType<typeof downloadAsset>>>
export type DownloadAssetQueryError = ErrorType<ErrorBody>


/**
 * Scope: read. Supports range requests.
 * @summary Download an asset
 */
export function useDownloadAsset<TData = Awaited<ReturnType<typeof downloadAsset>>, TError = ErrorType<ErrorBody>>(
 owner: string,
    repo: string,
    id: number,
    name: string, options: { query:Partial<UseQueryOptions<Awaited<ReturnType<typeof downloadAsset>>, TError, TData>> & Pick<
        DefinedInitialDataOptions<
          Awaited<ReturnType<typeof downloadAsset>>,
          TError,
          Awaited<ReturnType<typeof downloadAsset>>
        > , 'initialData'
      >, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  DefinedUseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: read. Supports range requests.
 * @summary Download an asset
 */
export function useDownloadAsset<TData = Awaited<ReturnType<typeof downloadAsset>>, TError = ErrorType<ErrorBody>>(
 owner: string,
    repo: string,
    id: number,
    name: string, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof downloadAsset>>, TError, TData>> & Pick<
        UndefinedInitialDataOptions<
          Awaited<ReturnType<typeof downloadAsset>>,
          TError,
          Awaited<ReturnType<typeof downloadAsset>>
        > , 'initialData'
      >, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: read. Supports range requests.
 * @summary Download an asset
 */
export function useDownloadAsset<TData = Awaited<ReturnType<typeof downloadAsset>>, TError = ErrorType<ErrorBody>>(
 owner: string,
    repo: string,
    id: number,
    name: string, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof downloadAsset>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: read. Supports range requests.
 * @summary Download an asset
 */
export function useDownloadAsset<TData = Awaited<ReturnType<typeof downloadAsset>>, TError = ErrorType<ErrorBody>>(
 owner: string,
    repo: string,
    id: number,
    name: string, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof downloadAsset>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
 ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> } {

  const queryOptions = getDownloadAssetQueryOptions(owner,repo,id,name,options)

  const query = useQuery(queryOptions, queryClient) as  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> };

  return withQueryKey(query, queryOptions.queryKey);
}







export const getDeleteRuleUrl = (owner: string,
    repo: string,
    params: DeleteRuleParams,) => {
  const normalizedParams = new URLSearchParams();

  Object.entries(params || {}).forEach(([key, value]) => {

    if (value !== undefined) {
      normalizedParams.append(key, value === null ? 'null' : String(value))
    }
  });

  const stringifiedParams = normalizedParams.toString();

  return stringifiedParams.length > 0 ? `/api/repos/${encodeURIComponent(String(owner))}/${encodeURIComponent(String(repo))}/rules?${stringifiedParams}` : `/api/repos/${encodeURIComponent(String(owner))}/${encodeURIComponent(String(repo))}/rules`
}

/**
 * Scope: admin.
 * @summary Delete a branch rule
 */
export const deleteRule = async (owner: string,
    repo: string,
    params: DeleteRuleParams, options?: Parameters<typeof orvalFetch>[1]): Promise<DeletedWithEvent> => {

  return orvalFetch<DeletedWithEvent>(getDeleteRuleUrl(owner,repo,params),
  {
    ...options,
    method: 'DELETE'


  }
);}





export const getDeleteRuleMutationKey = () => ['deleteRule'] as const;

export const getDeleteRuleMutationOptions = <TError = ErrorType<ErrorBody>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof deleteRule>>, TError,DeleteRuleMutationVariables, TContext>, request?: SecondParameter<typeof orvalFetch>}
): UseMutationOptions<Awaited<ReturnType<typeof deleteRule>>, TError,DeleteRuleMutationVariables, TContext> => {

const mutationKey = getDeleteRuleMutationKey();
const {mutation: mutationOptions, request: requestOptions} = options ?
      options.mutation && 'mutationKey' in options.mutation && options.mutation.mutationKey ?
      options
      : {...options, mutation: {...options.mutation, mutationKey}}
      : {mutation: { mutationKey, }, request: undefined};




      const mutationFn: MutationFunction<Awaited<ReturnType<typeof deleteRule>>, DeleteRuleMutationVariables> = (props) => {
          const {owner,repo,params} = props ?? {};

          return  deleteRule(owner,repo,params,requestOptions)
        }






  return  { mutationFn, ...mutationOptions }}

    export type DeleteRuleMutationResult = NonNullable<Awaited<ReturnType<typeof deleteRule>>>

    export type DeleteRuleMutationError = ErrorType<ErrorBody>
    export type DeleteRuleMutationVariables = {owner: string;repo: string;params: DeleteRuleParams}

    /**
 * Scope: admin.
 * @summary Delete a branch rule
 */
export const useDeleteRule = <TError = ErrorType<ErrorBody>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof deleteRule>>, TError,DeleteRuleMutationVariables, TContext>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient): UseMutationResult<
        Awaited<ReturnType<typeof deleteRule>>,
        TError,
        DeleteRuleMutationVariables,
        TContext
      > => {
      return useMutation(getDeleteRuleMutationOptions(options), queryClient);
    }

export const getListRulesUrl = (owner: string,
    repo: string,) => {




  return `/api/repos/${encodeURIComponent(String(owner))}/${encodeURIComponent(String(repo))}/rules`
}

/**
 * Scope: read.
 * @summary List branch rules
 */
export const listRules = async (owner: string,
    repo: string, options?: Parameters<typeof orvalFetch>[1]): Promise<Rule[]> => {

  return orvalFetch<Rule[]>(getListRulesUrl(owner,repo),
  {
    ...options,
    method: 'GET'


  }
);}





export const getListRulesQueryKey = (owner: string,
    repo: string,) => {
    return [
    `/api/repos/${owner}/${repo}/rules`
    ] as const;
    }


export const getListRulesQueryOptions = <TData = Awaited<ReturnType<typeof listRules>>, TError = ErrorType<ErrorBody>>(owner: string,
    repo: string, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof listRules>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
) => {

const {query: queryOptions, request: requestOptions} = options ?? {};

  const queryKey =  queryOptions?.queryKey ?? getListRulesQueryKey(owner,repo);



    const queryFn: QueryFunction<Awaited<ReturnType<typeof listRules>>> = ({ signal }) => listRules(owner,repo, { signal, ...requestOptions });





   return  { queryKey, queryFn, enabled: owner !== null && owner !== undefined && repo !== null && repo !== undefined, ...queryOptions} as UseQueryOptions<Awaited<ReturnType<typeof listRules>>, TError, TData> & { queryKey: DataTag<QueryKey, TData, TError> }
}

export type ListRulesQueryResult = NonNullable<Awaited<ReturnType<typeof listRules>>>
export type ListRulesQueryError = ErrorType<ErrorBody>


/**
 * Scope: read.
 * @summary List branch rules
 */
export function useListRules<TData = Awaited<ReturnType<typeof listRules>>, TError = ErrorType<ErrorBody>>(
 owner: string,
    repo: string, options: { query:Partial<UseQueryOptions<Awaited<ReturnType<typeof listRules>>, TError, TData>> & Pick<
        DefinedInitialDataOptions<
          Awaited<ReturnType<typeof listRules>>,
          TError,
          Awaited<ReturnType<typeof listRules>>
        > , 'initialData'
      >, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  DefinedUseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: read.
 * @summary List branch rules
 */
export function useListRules<TData = Awaited<ReturnType<typeof listRules>>, TError = ErrorType<ErrorBody>>(
 owner: string,
    repo: string, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof listRules>>, TError, TData>> & Pick<
        UndefinedInitialDataOptions<
          Awaited<ReturnType<typeof listRules>>,
          TError,
          Awaited<ReturnType<typeof listRules>>
        > , 'initialData'
      >, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: read.
 * @summary List branch rules
 */
export function useListRules<TData = Awaited<ReturnType<typeof listRules>>, TError = ErrorType<ErrorBody>>(
 owner: string,
    repo: string, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof listRules>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: read.
 * @summary List branch rules
 */
export function useListRules<TData = Awaited<ReturnType<typeof listRules>>, TError = ErrorType<ErrorBody>>(
 owner: string,
    repo: string, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof listRules>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
 ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> } {

  const queryOptions = getListRulesQueryOptions(owner,repo,options)

  const query = useQuery(queryOptions, queryClient) as  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> };

  return withQueryKey(query, queryOptions.queryKey);
}







export const getSetRuleUrl = (owner: string,
    repo: string,) => {




  return `/api/repos/${encodeURIComponent(String(owner))}/${encodeURIComponent(String(repo))}/rules`
}

/**
 * Scope: admin.
 * @summary Create or replace the rule for a branch pattern
 */
export const setRule = async (owner: string,
    repo: string,
    setRuleRequest: SetRuleRequest, options?: Parameters<typeof orvalFetch>[1]): Promise<RuleWrite> => {

    const getHeaders = (h?: NonNullable<RequestInit['headers']>): Record<string, string | readonly string[]> => {
    if (!h) return {};
    if (h instanceof Headers) return Object.fromEntries(h.entries());
    if (Symbol.iterator in h) {
      return Object.fromEntries(
        Array.from(h as Iterable<Iterable<string>>, (entry) => Array.from(entry) as [string, string]),
      );
    }
    const headers: Record<string, string | readonly string[]> = {};
    for (const [name, value] of Object.entries<string | readonly string[] | undefined>(h)) {
      if (value !== undefined) headers[name] = value;
    }
    return headers;
  };
return orvalFetch<RuleWrite>(getSetRuleUrl(owner,repo),
  {
    ...options,
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...getHeaders(options?.headers) },
    body: JSON.stringify(setRuleRequest)
  }
);}





export const getSetRuleMutationKey = () => ['setRule'] as const;

export const getSetRuleMutationOptions = <TError = ErrorType<ErrorBody>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof setRule>>, TError,SetRuleMutationVariables, TContext>, request?: SecondParameter<typeof orvalFetch>}
): UseMutationOptions<Awaited<ReturnType<typeof setRule>>, TError,SetRuleMutationVariables, TContext> => {

const mutationKey = getSetRuleMutationKey();
const {mutation: mutationOptions, request: requestOptions} = options ?
      options.mutation && 'mutationKey' in options.mutation && options.mutation.mutationKey ?
      options
      : {...options, mutation: {...options.mutation, mutationKey}}
      : {mutation: { mutationKey, }, request: undefined};




      const mutationFn: MutationFunction<Awaited<ReturnType<typeof setRule>>, SetRuleMutationVariables> = (props) => {
          const {owner,repo,data} = props ?? {};

          return  setRule(owner,repo,data,requestOptions)
        }






  return  { mutationFn, ...mutationOptions }}

    export type SetRuleMutationResult = NonNullable<Awaited<ReturnType<typeof setRule>>>
    export type SetRuleMutationBody = SetRuleRequest
    export type SetRuleMutationError = ErrorType<ErrorBody>
    export type SetRuleMutationVariables = {owner: string;repo: string;data: SetRuleRequest}

    /**
 * Scope: admin.
 * @summary Create or replace the rule for a branch pattern
 */
export const useSetRule = <TError = ErrorType<ErrorBody>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof setRule>>, TError,SetRuleMutationVariables, TContext>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient): UseMutationResult<
        Awaited<ReturnType<typeof setRule>>,
        TError,
        SetRuleMutationVariables,
        TContext
      > => {
      return useMutation(getSetRuleMutationOptions(options), queryClient);
    }

export const getListRunsUrl = (owner: string,
    repo: string,
    params?: ListRunsParams,) => {
  const normalizedParams = new URLSearchParams();

  Object.entries(params || {}).forEach(([key, value]) => {

    if (value !== undefined) {
      normalizedParams.append(key, value === null ? 'null' : String(value))
    }
  });

  const stringifiedParams = normalizedParams.toString();

  return stringifiedParams.length > 0 ? `/api/repos/${encodeURIComponent(String(owner))}/${encodeURIComponent(String(repo))}/runs?${stringifiedParams}` : `/api/repos/${encodeURIComponent(String(owner))}/${encodeURIComponent(String(repo))}/runs`
}

/**
 * Scope: read.
 * @summary List Actions runs
 */
export const listRuns = async (owner: string,
    repo: string,
    params?: ListRunsParams, options?: Parameters<typeof orvalFetch>[1]): Promise<Run[]> => {

  return orvalFetch<Run[]>(getListRunsUrl(owner,repo,params),
  {
    ...options,
    method: 'GET'


  }
);}





export const getListRunsQueryKey = (owner: string,
    repo: string,
    params?: ListRunsParams,) => {
    return [
    `/api/repos/${owner}/${repo}/runs`, ...(params ? [params] : [])
    ] as const;
    }


export const getListRunsQueryOptions = <TData = Awaited<ReturnType<typeof listRuns>>, TError = ErrorType<ErrorBody>>(owner: string,
    repo: string,
    params?: ListRunsParams, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof listRuns>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
) => {

const {query: queryOptions, request: requestOptions} = options ?? {};

  const queryKey =  queryOptions?.queryKey ?? getListRunsQueryKey(owner,repo,params);



    const queryFn: QueryFunction<Awaited<ReturnType<typeof listRuns>>> = ({ signal }) => listRuns(owner,repo,params, { signal, ...requestOptions });





   return  { queryKey, queryFn, enabled: owner !== null && owner !== undefined && repo !== null && repo !== undefined, ...queryOptions} as UseQueryOptions<Awaited<ReturnType<typeof listRuns>>, TError, TData> & { queryKey: DataTag<QueryKey, TData, TError> }
}

export type ListRunsQueryResult = NonNullable<Awaited<ReturnType<typeof listRuns>>>
export type ListRunsQueryError = ErrorType<ErrorBody>


/**
 * Scope: read.
 * @summary List Actions runs
 */
export function useListRuns<TData = Awaited<ReturnType<typeof listRuns>>, TError = ErrorType<ErrorBody>>(
 owner: string,
    repo: string,
    params: undefined |  ListRunsParams, options: { query:Partial<UseQueryOptions<Awaited<ReturnType<typeof listRuns>>, TError, TData>> & Pick<
        DefinedInitialDataOptions<
          Awaited<ReturnType<typeof listRuns>>,
          TError,
          Awaited<ReturnType<typeof listRuns>>
        > , 'initialData'
      >, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  DefinedUseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: read.
 * @summary List Actions runs
 */
export function useListRuns<TData = Awaited<ReturnType<typeof listRuns>>, TError = ErrorType<ErrorBody>>(
 owner: string,
    repo: string,
    params?: ListRunsParams, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof listRuns>>, TError, TData>> & Pick<
        UndefinedInitialDataOptions<
          Awaited<ReturnType<typeof listRuns>>,
          TError,
          Awaited<ReturnType<typeof listRuns>>
        > , 'initialData'
      >, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: read.
 * @summary List Actions runs
 */
export function useListRuns<TData = Awaited<ReturnType<typeof listRuns>>, TError = ErrorType<ErrorBody>>(
 owner: string,
    repo: string,
    params?: ListRunsParams, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof listRuns>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: read.
 * @summary List Actions runs
 */
export function useListRuns<TData = Awaited<ReturnType<typeof listRuns>>, TError = ErrorType<ErrorBody>>(
 owner: string,
    repo: string,
    params?: ListRunsParams, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof listRuns>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
 ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> } {

  const queryOptions = getListRunsQueryOptions(owner,repo,params,options)

  const query = useQuery(queryOptions, queryClient) as  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> };

  return withQueryKey(query, queryOptions.queryKey);
}







export const getGetRunUrl = (owner: string,
    repo: string,
    number: number,) => {




  return `/api/repos/${encodeURIComponent(String(owner))}/${encodeURIComponent(String(repo))}/runs/${encodeURIComponent(String(number))}`
}

/**
 * Scope: read.
 * @summary Get a run with its jobs and steps
 */
export const getRun = async (owner: string,
    repo: string,
    number: number, options?: Parameters<typeof orvalFetch>[1]): Promise<Run> => {

  return orvalFetch<Run>(getGetRunUrl(owner,repo,number),
  {
    ...options,
    method: 'GET'


  }
);}





export const getGetRunQueryKey = (owner: string,
    repo: string,
    number: number,) => {
    return [
    `/api/repos/${owner}/${repo}/runs/${number}`
    ] as const;
    }


export const getGetRunQueryOptions = <TData = Awaited<ReturnType<typeof getRun>>, TError = ErrorType<ErrorBody>>(owner: string,
    repo: string,
    number: number, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof getRun>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
) => {

const {query: queryOptions, request: requestOptions} = options ?? {};

  const queryKey =  queryOptions?.queryKey ?? getGetRunQueryKey(owner,repo,number);



    const queryFn: QueryFunction<Awaited<ReturnType<typeof getRun>>> = ({ signal }) => getRun(owner,repo,number, { signal, ...requestOptions });





   return  { queryKey, queryFn, enabled: owner !== null && owner !== undefined && repo !== null && repo !== undefined && number !== null && number !== undefined, ...queryOptions} as UseQueryOptions<Awaited<ReturnType<typeof getRun>>, TError, TData> & { queryKey: DataTag<QueryKey, TData, TError> }
}

export type GetRunQueryResult = NonNullable<Awaited<ReturnType<typeof getRun>>>
export type GetRunQueryError = ErrorType<ErrorBody>


/**
 * Scope: read.
 * @summary Get a run with its jobs and steps
 */
export function useGetRun<TData = Awaited<ReturnType<typeof getRun>>, TError = ErrorType<ErrorBody>>(
 owner: string,
    repo: string,
    number: number, options: { query:Partial<UseQueryOptions<Awaited<ReturnType<typeof getRun>>, TError, TData>> & Pick<
        DefinedInitialDataOptions<
          Awaited<ReturnType<typeof getRun>>,
          TError,
          Awaited<ReturnType<typeof getRun>>
        > , 'initialData'
      >, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  DefinedUseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: read.
 * @summary Get a run with its jobs and steps
 */
export function useGetRun<TData = Awaited<ReturnType<typeof getRun>>, TError = ErrorType<ErrorBody>>(
 owner: string,
    repo: string,
    number: number, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof getRun>>, TError, TData>> & Pick<
        UndefinedInitialDataOptions<
          Awaited<ReturnType<typeof getRun>>,
          TError,
          Awaited<ReturnType<typeof getRun>>
        > , 'initialData'
      >, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: read.
 * @summary Get a run with its jobs and steps
 */
export function useGetRun<TData = Awaited<ReturnType<typeof getRun>>, TError = ErrorType<ErrorBody>>(
 owner: string,
    repo: string,
    number: number, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof getRun>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: read.
 * @summary Get a run with its jobs and steps
 */
export function useGetRun<TData = Awaited<ReturnType<typeof getRun>>, TError = ErrorType<ErrorBody>>(
 owner: string,
    repo: string,
    number: number, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof getRun>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
 ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> } {

  const queryOptions = getGetRunQueryOptions(owner,repo,number,options)

  const query = useQuery(queryOptions, queryClient) as  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> };

  return withQueryKey(query, queryOptions.queryKey);
}







export const getListRunArtifactsUrl = (owner: string,
    repo: string,
    number: number,) => {




  return `/api/repos/${encodeURIComponent(String(owner))}/${encodeURIComponent(String(repo))}/runs/${encodeURIComponent(String(number))}/artifacts`
}

/**
 * Scope: read. Jobs upload artifacts with upload-artifact; they're deleted with the run, or earlier when the upload set retention-days.
 * @summary List a run's artifacts
 */
export const listRunArtifacts = async (owner: string,
    repo: string,
    number: number, options?: Parameters<typeof orvalFetch>[1]): Promise<RunArtifact[]> => {

  return orvalFetch<RunArtifact[]>(getListRunArtifactsUrl(owner,repo,number),
  {
    ...options,
    method: 'GET'


  }
);}





export const getListRunArtifactsQueryKey = (owner: string,
    repo: string,
    number: number,) => {
    return [
    `/api/repos/${owner}/${repo}/runs/${number}/artifacts`
    ] as const;
    }


export const getListRunArtifactsQueryOptions = <TData = Awaited<ReturnType<typeof listRunArtifacts>>, TError = ErrorType<ErrorBody>>(owner: string,
    repo: string,
    number: number, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof listRunArtifacts>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
) => {

const {query: queryOptions, request: requestOptions} = options ?? {};

  const queryKey =  queryOptions?.queryKey ?? getListRunArtifactsQueryKey(owner,repo,number);



    const queryFn: QueryFunction<Awaited<ReturnType<typeof listRunArtifacts>>> = ({ signal }) => listRunArtifacts(owner,repo,number, { signal, ...requestOptions });





   return  { queryKey, queryFn, enabled: owner !== null && owner !== undefined && repo !== null && repo !== undefined && number !== null && number !== undefined, ...queryOptions} as UseQueryOptions<Awaited<ReturnType<typeof listRunArtifacts>>, TError, TData> & { queryKey: DataTag<QueryKey, TData, TError> }
}

export type ListRunArtifactsQueryResult = NonNullable<Awaited<ReturnType<typeof listRunArtifacts>>>
export type ListRunArtifactsQueryError = ErrorType<ErrorBody>


/**
 * Scope: read. Jobs upload artifacts with upload-artifact; they're deleted with the run, or earlier when the upload set retention-days.
 * @summary List a run's artifacts
 */
export function useListRunArtifacts<TData = Awaited<ReturnType<typeof listRunArtifacts>>, TError = ErrorType<ErrorBody>>(
 owner: string,
    repo: string,
    number: number, options: { query:Partial<UseQueryOptions<Awaited<ReturnType<typeof listRunArtifacts>>, TError, TData>> & Pick<
        DefinedInitialDataOptions<
          Awaited<ReturnType<typeof listRunArtifacts>>,
          TError,
          Awaited<ReturnType<typeof listRunArtifacts>>
        > , 'initialData'
      >, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  DefinedUseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: read. Jobs upload artifacts with upload-artifact; they're deleted with the run, or earlier when the upload set retention-days.
 * @summary List a run's artifacts
 */
export function useListRunArtifacts<TData = Awaited<ReturnType<typeof listRunArtifacts>>, TError = ErrorType<ErrorBody>>(
 owner: string,
    repo: string,
    number: number, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof listRunArtifacts>>, TError, TData>> & Pick<
        UndefinedInitialDataOptions<
          Awaited<ReturnType<typeof listRunArtifacts>>,
          TError,
          Awaited<ReturnType<typeof listRunArtifacts>>
        > , 'initialData'
      >, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: read. Jobs upload artifacts with upload-artifact; they're deleted with the run, or earlier when the upload set retention-days.
 * @summary List a run's artifacts
 */
export function useListRunArtifacts<TData = Awaited<ReturnType<typeof listRunArtifacts>>, TError = ErrorType<ErrorBody>>(
 owner: string,
    repo: string,
    number: number, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof listRunArtifacts>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: read. Jobs upload artifacts with upload-artifact; they're deleted with the run, or earlier when the upload set retention-days.
 * @summary List a run's artifacts
 */
export function useListRunArtifacts<TData = Awaited<ReturnType<typeof listRunArtifacts>>, TError = ErrorType<ErrorBody>>(
 owner: string,
    repo: string,
    number: number, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof listRunArtifacts>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
 ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> } {

  const queryOptions = getListRunArtifactsQueryOptions(owner,repo,number,options)

  const query = useQuery(queryOptions, queryClient) as  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> };

  return withQueryKey(query, queryOptions.queryKey);
}







export const getDownloadRunArtifactUrl = (owner: string,
    repo: string,
    number: number,
    name: string,) => {




  return `/api/repos/${encodeURIComponent(String(owner))}/${encodeURIComponent(String(repo))}/runs/${encodeURIComponent(String(number))}/artifacts/${encodeURIComponent(String(name))}`
}

/**
 * Scope: read. Supports range requests.
 * @summary Download an artifact as a zip
 */
export const downloadRunArtifact = async (owner: string,
    repo: string,
    number: number,
    name: string, options?: Parameters<typeof orvalFetch>[1]): Promise<Blob> => {

  return orvalFetch<Blob>(getDownloadRunArtifactUrl(owner,repo,number,name),
  {
    ...options,
    method: 'GET'


  }
);}





export const getDownloadRunArtifactQueryKey = (owner: string,
    repo: string,
    number: number,
    name: string,) => {
    return [
    `/api/repos/${owner}/${repo}/runs/${number}/artifacts/${name}`
    ] as const;
    }


export const getDownloadRunArtifactQueryOptions = <TData = Awaited<ReturnType<typeof downloadRunArtifact>>, TError = ErrorType<ErrorBody>>(owner: string,
    repo: string,
    number: number,
    name: string, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof downloadRunArtifact>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
) => {

const {query: queryOptions, request: requestOptions} = options ?? {};

  const queryKey =  queryOptions?.queryKey ?? getDownloadRunArtifactQueryKey(owner,repo,number,name);



    const queryFn: QueryFunction<Awaited<ReturnType<typeof downloadRunArtifact>>> = ({ signal }) => downloadRunArtifact(owner,repo,number,name, { signal, ...requestOptions });





   return  { queryKey, queryFn, enabled: owner !== null && owner !== undefined && repo !== null && repo !== undefined && number !== null && number !== undefined && name !== null && name !== undefined, ...queryOptions} as UseQueryOptions<Awaited<ReturnType<typeof downloadRunArtifact>>, TError, TData> & { queryKey: DataTag<QueryKey, TData, TError> }
}

export type DownloadRunArtifactQueryResult = NonNullable<Awaited<ReturnType<typeof downloadRunArtifact>>>
export type DownloadRunArtifactQueryError = ErrorType<ErrorBody>


/**
 * Scope: read. Supports range requests.
 * @summary Download an artifact as a zip
 */
export function useDownloadRunArtifact<TData = Awaited<ReturnType<typeof downloadRunArtifact>>, TError = ErrorType<ErrorBody>>(
 owner: string,
    repo: string,
    number: number,
    name: string, options: { query:Partial<UseQueryOptions<Awaited<ReturnType<typeof downloadRunArtifact>>, TError, TData>> & Pick<
        DefinedInitialDataOptions<
          Awaited<ReturnType<typeof downloadRunArtifact>>,
          TError,
          Awaited<ReturnType<typeof downloadRunArtifact>>
        > , 'initialData'
      >, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  DefinedUseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: read. Supports range requests.
 * @summary Download an artifact as a zip
 */
export function useDownloadRunArtifact<TData = Awaited<ReturnType<typeof downloadRunArtifact>>, TError = ErrorType<ErrorBody>>(
 owner: string,
    repo: string,
    number: number,
    name: string, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof downloadRunArtifact>>, TError, TData>> & Pick<
        UndefinedInitialDataOptions<
          Awaited<ReturnType<typeof downloadRunArtifact>>,
          TError,
          Awaited<ReturnType<typeof downloadRunArtifact>>
        > , 'initialData'
      >, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: read. Supports range requests.
 * @summary Download an artifact as a zip
 */
export function useDownloadRunArtifact<TData = Awaited<ReturnType<typeof downloadRunArtifact>>, TError = ErrorType<ErrorBody>>(
 owner: string,
    repo: string,
    number: number,
    name: string, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof downloadRunArtifact>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: read. Supports range requests.
 * @summary Download an artifact as a zip
 */
export function useDownloadRunArtifact<TData = Awaited<ReturnType<typeof downloadRunArtifact>>, TError = ErrorType<ErrorBody>>(
 owner: string,
    repo: string,
    number: number,
    name: string, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof downloadRunArtifact>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
 ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> } {

  const queryOptions = getDownloadRunArtifactQueryOptions(owner,repo,number,name,options)

  const query = useQuery(queryOptions, queryClient) as  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> };

  return withQueryKey(query, queryOptions.queryKey);
}







export const getCancelRunUrl = (owner: string,
    repo: string,
    number: number,) => {




  return `/api/repos/${encodeURIComponent(String(owner))}/${encodeURIComponent(String(repo))}/runs/${encodeURIComponent(String(number))}/cancel`
}

/**
 * Scope: write.
 * @summary Cancel a run
 */
export const cancelRun = async (owner: string,
    repo: string,
    number: number, options?: Parameters<typeof orvalFetch>[1]): Promise<RunCancelled> => {

  return orvalFetch<RunCancelled>(getCancelRunUrl(owner,repo,number),
  {
    ...options,
    method: 'POST'


  }
);}





export const getCancelRunMutationKey = () => ['cancelRun'] as const;

export const getCancelRunMutationOptions = <TError = ErrorType<ErrorBody>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof cancelRun>>, TError,CancelRunMutationVariables, TContext>, request?: SecondParameter<typeof orvalFetch>}
): UseMutationOptions<Awaited<ReturnType<typeof cancelRun>>, TError,CancelRunMutationVariables, TContext> => {

const mutationKey = getCancelRunMutationKey();
const {mutation: mutationOptions, request: requestOptions} = options ?
      options.mutation && 'mutationKey' in options.mutation && options.mutation.mutationKey ?
      options
      : {...options, mutation: {...options.mutation, mutationKey}}
      : {mutation: { mutationKey, }, request: undefined};




      const mutationFn: MutationFunction<Awaited<ReturnType<typeof cancelRun>>, CancelRunMutationVariables> = (props) => {
          const {owner,repo,number} = props ?? {};

          return  cancelRun(owner,repo,number,requestOptions)
        }






  return  { mutationFn, ...mutationOptions }}

    export type CancelRunMutationResult = NonNullable<Awaited<ReturnType<typeof cancelRun>>>

    export type CancelRunMutationError = ErrorType<ErrorBody>
    export type CancelRunMutationVariables = {owner: string;repo: string;number: number}

    /**
 * Scope: write.
 * @summary Cancel a run
 */
export const useCancelRun = <TError = ErrorType<ErrorBody>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof cancelRun>>, TError,CancelRunMutationVariables, TContext>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient): UseMutationResult<
        Awaited<ReturnType<typeof cancelRun>>,
        TError,
        CancelRunMutationVariables,
        TContext
      > => {
      return useMutation(getCancelRunMutationOptions(options), queryClient);
    }

export const getGetJobLogsUrl = (owner: string,
    repo: string,
    number: number,
    job: number,
    params?: GetJobLogsParams,) => {
  const normalizedParams = new URLSearchParams();

  Object.entries(params || {}).forEach(([key, value]) => {

    if (value !== undefined) {
      normalizedParams.append(key, value === null ? 'null' : String(value))
    }
  });

  const stringifiedParams = normalizedParams.toString();

  return stringifiedParams.length > 0 ? `/api/repos/${encodeURIComponent(String(owner))}/${encodeURIComponent(String(repo))}/runs/${encodeURIComponent(String(number))}/jobs/${encodeURIComponent(String(job))}/logs?${stringifiedParams}` : `/api/repos/${encodeURIComponent(String(owner))}/${encodeURIComponent(String(repo))}/runs/${encodeURIComponent(String(number))}/jobs/${encodeURIComponent(String(job))}/logs`
}

/**
 * Scope: read.
 * @summary A job's log lines
 */
export const getJobLogs = async (owner: string,
    repo: string,
    number: number,
    job: number,
    params?: GetJobLogsParams, options?: Parameters<typeof orvalFetch>[1]): Promise<string> => {

  return orvalFetch<string>(getGetJobLogsUrl(owner,repo,number,job,params),
  {
    ...options,
    method: 'GET'


  }
);}





export const getGetJobLogsQueryKey = (owner: string,
    repo: string,
    number: number,
    job: number,
    params?: GetJobLogsParams,) => {
    return [
    `/api/repos/${owner}/${repo}/runs/${number}/jobs/${job}/logs`, ...(params ? [params] : [])
    ] as const;
    }


export const getGetJobLogsQueryOptions = <TData = Awaited<ReturnType<typeof getJobLogs>>, TError = ErrorType<ErrorBody>>(owner: string,
    repo: string,
    number: number,
    job: number,
    params?: GetJobLogsParams, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof getJobLogs>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
) => {

const {query: queryOptions, request: requestOptions} = options ?? {};

  const queryKey =  queryOptions?.queryKey ?? getGetJobLogsQueryKey(owner,repo,number,job,params);



    const queryFn: QueryFunction<Awaited<ReturnType<typeof getJobLogs>>> = ({ signal }) => getJobLogs(owner,repo,number,job,params, { signal, ...requestOptions });





   return  { queryKey, queryFn, enabled: owner !== null && owner !== undefined && repo !== null && repo !== undefined && number !== null && number !== undefined && job !== null && job !== undefined, ...queryOptions} as UseQueryOptions<Awaited<ReturnType<typeof getJobLogs>>, TError, TData> & { queryKey: DataTag<QueryKey, TData, TError> }
}

export type GetJobLogsQueryResult = NonNullable<Awaited<ReturnType<typeof getJobLogs>>>
export type GetJobLogsQueryError = ErrorType<ErrorBody>


/**
 * Scope: read.
 * @summary A job's log lines
 */
export function useGetJobLogs<TData = Awaited<ReturnType<typeof getJobLogs>>, TError = ErrorType<ErrorBody>>(
 owner: string,
    repo: string,
    number: number,
    job: number,
    params: undefined |  GetJobLogsParams, options: { query:Partial<UseQueryOptions<Awaited<ReturnType<typeof getJobLogs>>, TError, TData>> & Pick<
        DefinedInitialDataOptions<
          Awaited<ReturnType<typeof getJobLogs>>,
          TError,
          Awaited<ReturnType<typeof getJobLogs>>
        > , 'initialData'
      >, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  DefinedUseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: read.
 * @summary A job's log lines
 */
export function useGetJobLogs<TData = Awaited<ReturnType<typeof getJobLogs>>, TError = ErrorType<ErrorBody>>(
 owner: string,
    repo: string,
    number: number,
    job: number,
    params?: GetJobLogsParams, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof getJobLogs>>, TError, TData>> & Pick<
        UndefinedInitialDataOptions<
          Awaited<ReturnType<typeof getJobLogs>>,
          TError,
          Awaited<ReturnType<typeof getJobLogs>>
        > , 'initialData'
      >, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: read.
 * @summary A job's log lines
 */
export function useGetJobLogs<TData = Awaited<ReturnType<typeof getJobLogs>>, TError = ErrorType<ErrorBody>>(
 owner: string,
    repo: string,
    number: number,
    job: number,
    params?: GetJobLogsParams, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof getJobLogs>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: read.
 * @summary A job's log lines
 */
export function useGetJobLogs<TData = Awaited<ReturnType<typeof getJobLogs>>, TError = ErrorType<ErrorBody>>(
 owner: string,
    repo: string,
    number: number,
    job: number,
    params?: GetJobLogsParams, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof getJobLogs>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
 ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> } {

  const queryOptions = getGetJobLogsQueryOptions(owner,repo,number,job,params,options)

  const query = useQuery(queryOptions, queryClient) as  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> };

  return withQueryKey(query, queryOptions.queryKey);
}







export const getRerunRunUrl = (owner: string,
    repo: string,
    number: number,
    params?: RerunRunParams,) => {
  const normalizedParams = new URLSearchParams();

  Object.entries(params || {}).forEach(([key, value]) => {

    if (value !== undefined) {
      normalizedParams.append(key, value === null ? 'null' : String(value))
    }
  });

  const stringifiedParams = normalizedParams.toString();

  return stringifiedParams.length > 0 ? `/api/repos/${encodeURIComponent(String(owner))}/${encodeURIComponent(String(repo))}/runs/${encodeURIComponent(String(number))}/rerun?${stringifiedParams}` : `/api/repos/${encodeURIComponent(String(owner))}/${encodeURIComponent(String(repo))}/runs/${encodeURIComponent(String(number))}/rerun`
}

/**
 * Scope: write.
 * @summary Rerun a run
 */
export const rerunRun = async (owner: string,
    repo: string,
    number: number,
    params?: RerunRunParams, options?: Parameters<typeof orvalFetch>[1]): Promise<RunWrite> => {

  return orvalFetch<RunWrite>(getRerunRunUrl(owner,repo,number,params),
  {
    ...options,
    method: 'POST'


  }
);}





export const getRerunRunMutationKey = () => ['rerunRun'] as const;

export const getRerunRunMutationOptions = <TError = ErrorType<ErrorBody>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof rerunRun>>, TError,RerunRunMutationVariables, TContext>, request?: SecondParameter<typeof orvalFetch>}
): UseMutationOptions<Awaited<ReturnType<typeof rerunRun>>, TError,RerunRunMutationVariables, TContext> => {

const mutationKey = getRerunRunMutationKey();
const {mutation: mutationOptions, request: requestOptions} = options ?
      options.mutation && 'mutationKey' in options.mutation && options.mutation.mutationKey ?
      options
      : {...options, mutation: {...options.mutation, mutationKey}}
      : {mutation: { mutationKey, }, request: undefined};




      const mutationFn: MutationFunction<Awaited<ReturnType<typeof rerunRun>>, RerunRunMutationVariables> = (props) => {
          const {owner,repo,number,params} = props ?? {};

          return  rerunRun(owner,repo,number,params,requestOptions)
        }






  return  { mutationFn, ...mutationOptions }}

    export type RerunRunMutationResult = NonNullable<Awaited<ReturnType<typeof rerunRun>>>

    export type RerunRunMutationError = ErrorType<ErrorBody>
    export type RerunRunMutationVariables = {owner: string;repo: string;number: number;params?: RerunRunParams}

    /**
 * Scope: write.
 * @summary Rerun a run
 */
export const useRerunRun = <TError = ErrorType<ErrorBody>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof rerunRun>>, TError,RerunRunMutationVariables, TContext>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient): UseMutationResult<
        Awaited<ReturnType<typeof rerunRun>>,
        TError,
        RerunRunMutationVariables,
        TContext
      > => {
      return useMutation(getRerunRunMutationOptions(options), queryClient);
    }

export const getListSecretsUrl = (owner: string,
    repo: string,) => {




  return `/api/repos/${encodeURIComponent(String(owner))}/${encodeURIComponent(String(repo))}/secrets`
}

/**
 * Scope: admin.
 * @summary List secrets, without their values
 */
export const listSecrets = async (owner: string,
    repo: string, options?: Parameters<typeof orvalFetch>[1]): Promise<Secret[]> => {

  return orvalFetch<Secret[]>(getListSecretsUrl(owner,repo),
  {
    ...options,
    method: 'GET'


  }
);}





export const getListSecretsQueryKey = (owner: string,
    repo: string,) => {
    return [
    `/api/repos/${owner}/${repo}/secrets`
    ] as const;
    }


export const getListSecretsQueryOptions = <TData = Awaited<ReturnType<typeof listSecrets>>, TError = ErrorType<ErrorBody>>(owner: string,
    repo: string, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof listSecrets>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
) => {

const {query: queryOptions, request: requestOptions} = options ?? {};

  const queryKey =  queryOptions?.queryKey ?? getListSecretsQueryKey(owner,repo);



    const queryFn: QueryFunction<Awaited<ReturnType<typeof listSecrets>>> = ({ signal }) => listSecrets(owner,repo, { signal, ...requestOptions });





   return  { queryKey, queryFn, enabled: owner !== null && owner !== undefined && repo !== null && repo !== undefined, ...queryOptions} as UseQueryOptions<Awaited<ReturnType<typeof listSecrets>>, TError, TData> & { queryKey: DataTag<QueryKey, TData, TError> }
}

export type ListSecretsQueryResult = NonNullable<Awaited<ReturnType<typeof listSecrets>>>
export type ListSecretsQueryError = ErrorType<ErrorBody>


/**
 * Scope: admin.
 * @summary List secrets, without their values
 */
export function useListSecrets<TData = Awaited<ReturnType<typeof listSecrets>>, TError = ErrorType<ErrorBody>>(
 owner: string,
    repo: string, options: { query:Partial<UseQueryOptions<Awaited<ReturnType<typeof listSecrets>>, TError, TData>> & Pick<
        DefinedInitialDataOptions<
          Awaited<ReturnType<typeof listSecrets>>,
          TError,
          Awaited<ReturnType<typeof listSecrets>>
        > , 'initialData'
      >, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  DefinedUseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: admin.
 * @summary List secrets, without their values
 */
export function useListSecrets<TData = Awaited<ReturnType<typeof listSecrets>>, TError = ErrorType<ErrorBody>>(
 owner: string,
    repo: string, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof listSecrets>>, TError, TData>> & Pick<
        UndefinedInitialDataOptions<
          Awaited<ReturnType<typeof listSecrets>>,
          TError,
          Awaited<ReturnType<typeof listSecrets>>
        > , 'initialData'
      >, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: admin.
 * @summary List secrets, without their values
 */
export function useListSecrets<TData = Awaited<ReturnType<typeof listSecrets>>, TError = ErrorType<ErrorBody>>(
 owner: string,
    repo: string, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof listSecrets>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: admin.
 * @summary List secrets, without their values
 */
export function useListSecrets<TData = Awaited<ReturnType<typeof listSecrets>>, TError = ErrorType<ErrorBody>>(
 owner: string,
    repo: string, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof listSecrets>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
 ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> } {

  const queryOptions = getListSecretsQueryOptions(owner,repo,options)

  const query = useQuery(queryOptions, queryClient) as  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> };

  return withQueryKey(query, queryOptions.queryKey);
}







export const getDeleteSecretUrl = (owner: string,
    repo: string,
    name: string,) => {




  return `/api/repos/${encodeURIComponent(String(owner))}/${encodeURIComponent(String(repo))}/secrets/${encodeURIComponent(String(name))}`
}

/**
 * Scope: admin.
 * @summary Delete a secret
 */
export const deleteSecret = async (owner: string,
    repo: string,
    name: string, options?: Parameters<typeof orvalFetch>[1]): Promise<DeletedWithEvent> => {

  return orvalFetch<DeletedWithEvent>(getDeleteSecretUrl(owner,repo,name),
  {
    ...options,
    method: 'DELETE'


  }
);}





export const getDeleteSecretMutationKey = () => ['deleteSecret'] as const;

export const getDeleteSecretMutationOptions = <TError = ErrorType<ErrorBody>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof deleteSecret>>, TError,DeleteSecretMutationVariables, TContext>, request?: SecondParameter<typeof orvalFetch>}
): UseMutationOptions<Awaited<ReturnType<typeof deleteSecret>>, TError,DeleteSecretMutationVariables, TContext> => {

const mutationKey = getDeleteSecretMutationKey();
const {mutation: mutationOptions, request: requestOptions} = options ?
      options.mutation && 'mutationKey' in options.mutation && options.mutation.mutationKey ?
      options
      : {...options, mutation: {...options.mutation, mutationKey}}
      : {mutation: { mutationKey, }, request: undefined};




      const mutationFn: MutationFunction<Awaited<ReturnType<typeof deleteSecret>>, DeleteSecretMutationVariables> = (props) => {
          const {owner,repo,name} = props ?? {};

          return  deleteSecret(owner,repo,name,requestOptions)
        }






  return  { mutationFn, ...mutationOptions }}

    export type DeleteSecretMutationResult = NonNullable<Awaited<ReturnType<typeof deleteSecret>>>

    export type DeleteSecretMutationError = ErrorType<ErrorBody>
    export type DeleteSecretMutationVariables = {owner: string;repo: string;name: string}

    /**
 * Scope: admin.
 * @summary Delete a secret
 */
export const useDeleteSecret = <TError = ErrorType<ErrorBody>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof deleteSecret>>, TError,DeleteSecretMutationVariables, TContext>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient): UseMutationResult<
        Awaited<ReturnType<typeof deleteSecret>>,
        TError,
        DeleteSecretMutationVariables,
        TContext
      > => {
      return useMutation(getDeleteSecretMutationOptions(options), queryClient);
    }

export const getSetSecretUrl = (owner: string,
    repo: string,
    name: string,) => {




  return `/api/repos/${encodeURIComponent(String(owner))}/${encodeURIComponent(String(repo))}/secrets/${encodeURIComponent(String(name))}`
}

/**
 * Scope: admin.
 * @summary Set a secret
 */
export const setSecret = async (owner: string,
    repo: string,
    name: string,
    valueRequest: ValueRequest, options?: Parameters<typeof orvalFetch>[1]): Promise<SecretSet> => {

    const getHeaders = (h?: NonNullable<RequestInit['headers']>): Record<string, string | readonly string[]> => {
    if (!h) return {};
    if (h instanceof Headers) return Object.fromEntries(h.entries());
    if (Symbol.iterator in h) {
      return Object.fromEntries(
        Array.from(h as Iterable<Iterable<string>>, (entry) => Array.from(entry) as [string, string]),
      );
    }
    const headers: Record<string, string | readonly string[]> = {};
    for (const [name, value] of Object.entries<string | readonly string[] | undefined>(h)) {
      if (value !== undefined) headers[name] = value;
    }
    return headers;
  };
return orvalFetch<SecretSet>(getSetSecretUrl(owner,repo,name),
  {
    ...options,
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', ...getHeaders(options?.headers) },
    body: JSON.stringify(valueRequest)
  }
);}





export const getSetSecretMutationKey = () => ['setSecret'] as const;

export const getSetSecretMutationOptions = <TError = ErrorType<ErrorBody>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof setSecret>>, TError,SetSecretMutationVariables, TContext>, request?: SecondParameter<typeof orvalFetch>}
): UseMutationOptions<Awaited<ReturnType<typeof setSecret>>, TError,SetSecretMutationVariables, TContext> => {

const mutationKey = getSetSecretMutationKey();
const {mutation: mutationOptions, request: requestOptions} = options ?
      options.mutation && 'mutationKey' in options.mutation && options.mutation.mutationKey ?
      options
      : {...options, mutation: {...options.mutation, mutationKey}}
      : {mutation: { mutationKey, }, request: undefined};




      const mutationFn: MutationFunction<Awaited<ReturnType<typeof setSecret>>, SetSecretMutationVariables> = (props) => {
          const {owner,repo,name,data} = props ?? {};

          return  setSecret(owner,repo,name,data,requestOptions)
        }






  return  { mutationFn, ...mutationOptions }}

    export type SetSecretMutationResult = NonNullable<Awaited<ReturnType<typeof setSecret>>>
    export type SetSecretMutationBody = ValueRequest
    export type SetSecretMutationError = ErrorType<ErrorBody>
    export type SetSecretMutationVariables = {owner: string;repo: string;name: string;data: ValueRequest}

    /**
 * Scope: admin.
 * @summary Set a secret
 */
export const useSetSecret = <TError = ErrorType<ErrorBody>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof setSecret>>, TError,SetSecretMutationVariables, TContext>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient): UseMutationResult<
        Awaited<ReturnType<typeof setSecret>>,
        TError,
        SetSecretMutationVariables,
        TContext
      > => {
      return useMutation(getSetSecretMutationOptions(options), queryClient);
    }

export const getListTagsUrl = (owner: string,
    repo: string,) => {




  return `/api/repos/${encodeURIComponent(String(owner))}/${encodeURIComponent(String(repo))}/tags`
}

/**
 * Scope: read.
 * @summary List tags
 */
export const listTags = async (owner: string,
    repo: string, options?: Parameters<typeof orvalFetch>[1]): Promise<Tag[]> => {

  return orvalFetch<Tag[]>(getListTagsUrl(owner,repo),
  {
    ...options,
    method: 'GET'


  }
);}





export const getListTagsQueryKey = (owner: string,
    repo: string,) => {
    return [
    `/api/repos/${owner}/${repo}/tags`
    ] as const;
    }


export const getListTagsQueryOptions = <TData = Awaited<ReturnType<typeof listTags>>, TError = ErrorType<ErrorBody>>(owner: string,
    repo: string, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof listTags>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
) => {

const {query: queryOptions, request: requestOptions} = options ?? {};

  const queryKey =  queryOptions?.queryKey ?? getListTagsQueryKey(owner,repo);



    const queryFn: QueryFunction<Awaited<ReturnType<typeof listTags>>> = ({ signal }) => listTags(owner,repo, { signal, ...requestOptions });





   return  { queryKey, queryFn, enabled: owner !== null && owner !== undefined && repo !== null && repo !== undefined, ...queryOptions} as UseQueryOptions<Awaited<ReturnType<typeof listTags>>, TError, TData> & { queryKey: DataTag<QueryKey, TData, TError> }
}

export type ListTagsQueryResult = NonNullable<Awaited<ReturnType<typeof listTags>>>
export type ListTagsQueryError = ErrorType<ErrorBody>


/**
 * Scope: read.
 * @summary List tags
 */
export function useListTags<TData = Awaited<ReturnType<typeof listTags>>, TError = ErrorType<ErrorBody>>(
 owner: string,
    repo: string, options: { query:Partial<UseQueryOptions<Awaited<ReturnType<typeof listTags>>, TError, TData>> & Pick<
        DefinedInitialDataOptions<
          Awaited<ReturnType<typeof listTags>>,
          TError,
          Awaited<ReturnType<typeof listTags>>
        > , 'initialData'
      >, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  DefinedUseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: read.
 * @summary List tags
 */
export function useListTags<TData = Awaited<ReturnType<typeof listTags>>, TError = ErrorType<ErrorBody>>(
 owner: string,
    repo: string, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof listTags>>, TError, TData>> & Pick<
        UndefinedInitialDataOptions<
          Awaited<ReturnType<typeof listTags>>,
          TError,
          Awaited<ReturnType<typeof listTags>>
        > , 'initialData'
      >, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: read.
 * @summary List tags
 */
export function useListTags<TData = Awaited<ReturnType<typeof listTags>>, TError = ErrorType<ErrorBody>>(
 owner: string,
    repo: string, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof listTags>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: read.
 * @summary List tags
 */
export function useListTags<TData = Awaited<ReturnType<typeof listTags>>, TError = ErrorType<ErrorBody>>(
 owner: string,
    repo: string, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof listTags>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
 ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> } {

  const queryOptions = getListTagsQueryOptions(owner,repo,options)

  const query = useQuery(queryOptions, queryClient) as  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> };

  return withQueryKey(query, queryOptions.queryKey);
}







export const getCreateTaskUrl = (owner: string,
    repo: string,) => {




  return `/api/repos/${encodeURIComponent(String(owner))}/${encodeURIComponent(String(repo))}/tasks`
}

/**
 * Scope: write, with the signature of one of the caller's passkeys. The issue is assigned to the machine, and its start request expires after 10 minutes.
 * @summary Open an issue for a machine and ask it to start
 */
export const createTask = async (owner: string,
    repo: string,
    signedRequest: SignedRequest, options?: Parameters<typeof orvalFetch>[1]): Promise<ItemWrite> => {

    const getHeaders = (h?: NonNullable<RequestInit['headers']>): Record<string, string | readonly string[]> => {
    if (!h) return {};
    if (h instanceof Headers) return Object.fromEntries(h.entries());
    if (Symbol.iterator in h) {
      return Object.fromEntries(
        Array.from(h as Iterable<Iterable<string>>, (entry) => Array.from(entry) as [string, string]),
      );
    }
    const headers: Record<string, string | readonly string[]> = {};
    for (const [name, value] of Object.entries<string | readonly string[] | undefined>(h)) {
      if (value !== undefined) headers[name] = value;
    }
    return headers;
  };
return orvalFetch<ItemWrite>(getCreateTaskUrl(owner,repo),
  {
    ...options,
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...getHeaders(options?.headers) },
    body: JSON.stringify(signedRequest)
  }
);}





export const getCreateTaskMutationKey = () => ['createTask'] as const;

export const getCreateTaskMutationOptions = <TError = ErrorType<ErrorBody>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof createTask>>, TError,CreateTaskMutationVariables, TContext>, request?: SecondParameter<typeof orvalFetch>}
): UseMutationOptions<Awaited<ReturnType<typeof createTask>>, TError,CreateTaskMutationVariables, TContext> => {

const mutationKey = getCreateTaskMutationKey();
const {mutation: mutationOptions, request: requestOptions} = options ?
      options.mutation && 'mutationKey' in options.mutation && options.mutation.mutationKey ?
      options
      : {...options, mutation: {...options.mutation, mutationKey}}
      : {mutation: { mutationKey, }, request: undefined};




      const mutationFn: MutationFunction<Awaited<ReturnType<typeof createTask>>, CreateTaskMutationVariables> = (props) => {
          const {owner,repo,data} = props ?? {};

          return  createTask(owner,repo,data,requestOptions)
        }






  return  { mutationFn, ...mutationOptions }}

    export type CreateTaskMutationResult = NonNullable<Awaited<ReturnType<typeof createTask>>>
    export type CreateTaskMutationBody = SignedRequest
    export type CreateTaskMutationError = ErrorType<ErrorBody>
    export type CreateTaskMutationVariables = {owner: string;repo: string;data: SignedRequest}

    /**
 * Scope: write, with the signature of one of the caller's passkeys. The issue is assigned to the machine, and its start request expires after 10 minutes.
 * @summary Open an issue for a machine and ask it to start
 */
export const useCreateTask = <TError = ErrorType<ErrorBody>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof createTask>>, TError,CreateTaskMutationVariables, TContext>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient): UseMutationResult<
        Awaited<ReturnType<typeof createTask>>,
        TError,
        CreateTaskMutationVariables,
        TContext
      > => {
      return useMutation(getCreateTaskMutationOptions(options), queryClient);
    }

export const getChallengeTaskUrl = (owner: string,
    repo: string,) => {




  return `/api/repos/${encodeURIComponent(String(owner))}/${encodeURIComponent(String(repo))}/tasks/challenge`
}

/**
 * Scope: write. Returns the options for navigator.credentials.get. The signature is good once, within 5 minutes, for this machine, title, text and agent. Returns 409 when the machine doesn't start this repository's issues.
 * @summary Ask for the signature that opening and starting an issue at once needs
 */
export const challengeTask = async (owner: string,
    repo: string,
    startTerms: StartTerms, options?: Parameters<typeof orvalFetch>[1]): Promise<PasskeyOptions> => {

    const getHeaders = (h?: NonNullable<RequestInit['headers']>): Record<string, string | readonly string[]> => {
    if (!h) return {};
    if (h instanceof Headers) return Object.fromEntries(h.entries());
    if (Symbol.iterator in h) {
      return Object.fromEntries(
        Array.from(h as Iterable<Iterable<string>>, (entry) => Array.from(entry) as [string, string]),
      );
    }
    const headers: Record<string, string | readonly string[]> = {};
    for (const [name, value] of Object.entries<string | readonly string[] | undefined>(h)) {
      if (value !== undefined) headers[name] = value;
    }
    return headers;
  };
return orvalFetch<PasskeyOptions>(getChallengeTaskUrl(owner,repo),
  {
    ...options,
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...getHeaders(options?.headers) },
    body: JSON.stringify(startTerms)
  }
);}





export const getChallengeTaskMutationKey = () => ['challengeTask'] as const;

export const getChallengeTaskMutationOptions = <TError = ErrorType<ErrorBody>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof challengeTask>>, TError,ChallengeTaskMutationVariables, TContext>, request?: SecondParameter<typeof orvalFetch>}
): UseMutationOptions<Awaited<ReturnType<typeof challengeTask>>, TError,ChallengeTaskMutationVariables, TContext> => {

const mutationKey = getChallengeTaskMutationKey();
const {mutation: mutationOptions, request: requestOptions} = options ?
      options.mutation && 'mutationKey' in options.mutation && options.mutation.mutationKey ?
      options
      : {...options, mutation: {...options.mutation, mutationKey}}
      : {mutation: { mutationKey, }, request: undefined};




      const mutationFn: MutationFunction<Awaited<ReturnType<typeof challengeTask>>, ChallengeTaskMutationVariables> = (props) => {
          const {owner,repo,data} = props ?? {};

          return  challengeTask(owner,repo,data,requestOptions)
        }






  return  { mutationFn, ...mutationOptions }}

    export type ChallengeTaskMutationResult = NonNullable<Awaited<ReturnType<typeof challengeTask>>>
    export type ChallengeTaskMutationBody = StartTerms
    export type ChallengeTaskMutationError = ErrorType<ErrorBody>
    export type ChallengeTaskMutationVariables = {owner: string;repo: string;data: StartTerms}

    /**
 * Scope: write. Returns the options for navigator.credentials.get. The signature is good once, within 5 minutes, for this machine, title, text and agent. Returns 409 when the machine doesn't start this repository's issues.
 * @summary Ask for the signature that opening and starting an issue at once needs
 */
export const useChallengeTask = <TError = ErrorType<ErrorBody>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof challengeTask>>, TError,ChallengeTaskMutationVariables, TContext>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient): UseMutationResult<
        Awaited<ReturnType<typeof challengeTask>>,
        TError,
        ChallengeTaskMutationVariables,
        TContext
      > => {
      return useMutation(getChallengeTaskMutationOptions(options), queryClient);
    }

export const getGetRepositoryTreeUrl = (owner: string,
    repo: string,
    params?: GetRepositoryTreeParams,) => {
  const normalizedParams = new URLSearchParams();

  Object.entries(params || {}).forEach(([key, value]) => {

    if (value !== undefined) {
      normalizedParams.append(key, value === null ? 'null' : String(value))
    }
  });

  const stringifiedParams = normalizedParams.toString();

  return stringifiedParams.length > 0 ? `/api/repos/${encodeURIComponent(String(owner))}/${encodeURIComponent(String(repo))}/tree?${stringifiedParams}` : `/api/repos/${encodeURIComponent(String(owner))}/${encodeURIComponent(String(repo))}/tree`
}

/**
 * Scope: read.
 * @summary Browse repository files and rendered README
 */
export const getRepositoryTree = async (owner: string,
    repo: string,
    params?: GetRepositoryTreeParams, options?: Parameters<typeof orvalFetch>[1]): Promise<TreeResponse> => {

  return orvalFetch<TreeResponse>(getGetRepositoryTreeUrl(owner,repo,params),
  {
    ...options,
    method: 'GET'


  }
);}





export const getGetRepositoryTreeQueryKey = (owner: string,
    repo: string,
    params?: GetRepositoryTreeParams,) => {
    return [
    `/api/repos/${owner}/${repo}/tree`, ...(params ? [params] : [])
    ] as const;
    }


export const getGetRepositoryTreeQueryOptions = <TData = Awaited<ReturnType<typeof getRepositoryTree>>, TError = ErrorType<ErrorBody>>(owner: string,
    repo: string,
    params?: GetRepositoryTreeParams, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof getRepositoryTree>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
) => {

const {query: queryOptions, request: requestOptions} = options ?? {};

  const queryKey =  queryOptions?.queryKey ?? getGetRepositoryTreeQueryKey(owner,repo,params);



    const queryFn: QueryFunction<Awaited<ReturnType<typeof getRepositoryTree>>> = ({ signal }) => getRepositoryTree(owner,repo,params, { signal, ...requestOptions });





   return  { queryKey, queryFn, enabled: owner !== null && owner !== undefined && repo !== null && repo !== undefined, ...queryOptions} as UseQueryOptions<Awaited<ReturnType<typeof getRepositoryTree>>, TError, TData> & { queryKey: DataTag<QueryKey, TData, TError> }
}

export type GetRepositoryTreeQueryResult = NonNullable<Awaited<ReturnType<typeof getRepositoryTree>>>
export type GetRepositoryTreeQueryError = ErrorType<ErrorBody>


/**
 * Scope: read.
 * @summary Browse repository files and rendered README
 */
export function useGetRepositoryTree<TData = Awaited<ReturnType<typeof getRepositoryTree>>, TError = ErrorType<ErrorBody>>(
 owner: string,
    repo: string,
    params: undefined |  GetRepositoryTreeParams, options: { query:Partial<UseQueryOptions<Awaited<ReturnType<typeof getRepositoryTree>>, TError, TData>> & Pick<
        DefinedInitialDataOptions<
          Awaited<ReturnType<typeof getRepositoryTree>>,
          TError,
          Awaited<ReturnType<typeof getRepositoryTree>>
        > , 'initialData'
      >, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  DefinedUseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: read.
 * @summary Browse repository files and rendered README
 */
export function useGetRepositoryTree<TData = Awaited<ReturnType<typeof getRepositoryTree>>, TError = ErrorType<ErrorBody>>(
 owner: string,
    repo: string,
    params?: GetRepositoryTreeParams, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof getRepositoryTree>>, TError, TData>> & Pick<
        UndefinedInitialDataOptions<
          Awaited<ReturnType<typeof getRepositoryTree>>,
          TError,
          Awaited<ReturnType<typeof getRepositoryTree>>
        > , 'initialData'
      >, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: read.
 * @summary Browse repository files and rendered README
 */
export function useGetRepositoryTree<TData = Awaited<ReturnType<typeof getRepositoryTree>>, TError = ErrorType<ErrorBody>>(
 owner: string,
    repo: string,
    params?: GetRepositoryTreeParams, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof getRepositoryTree>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: read.
 * @summary Browse repository files and rendered README
 */
export function useGetRepositoryTree<TData = Awaited<ReturnType<typeof getRepositoryTree>>, TError = ErrorType<ErrorBody>>(
 owner: string,
    repo: string,
    params?: GetRepositoryTreeParams, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof getRepositoryTree>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
 ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> } {

  const queryOptions = getGetRepositoryTreeQueryOptions(owner,repo,params,options)

  const query = useQuery(queryOptions, queryClient) as  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> };

  return withQueryKey(query, queryOptions.queryKey);
}







export const getDeleteUpstreamUrl = (owner: string,
    repo: string,) => {




  return `/api/repos/${encodeURIComponent(String(owner))}/${encodeURIComponent(String(repo))}/upstream`
}

/**
 * Scope: admin. Branches and tags stay.
 * @summary Stop mirroring
 */
export const deleteUpstream = async (owner: string,
    repo: string, options?: Parameters<typeof orvalFetch>[1]): Promise<DeletedWithEvent> => {

  return orvalFetch<DeletedWithEvent>(getDeleteUpstreamUrl(owner,repo),
  {
    ...options,
    method: 'DELETE'


  }
);}





export const getDeleteUpstreamMutationKey = () => ['deleteUpstream'] as const;

export const getDeleteUpstreamMutationOptions = <TError = ErrorType<ErrorBody>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof deleteUpstream>>, TError,DeleteUpstreamMutationVariables, TContext>, request?: SecondParameter<typeof orvalFetch>}
): UseMutationOptions<Awaited<ReturnType<typeof deleteUpstream>>, TError,DeleteUpstreamMutationVariables, TContext> => {

const mutationKey = getDeleteUpstreamMutationKey();
const {mutation: mutationOptions, request: requestOptions} = options ?
      options.mutation && 'mutationKey' in options.mutation && options.mutation.mutationKey ?
      options
      : {...options, mutation: {...options.mutation, mutationKey}}
      : {mutation: { mutationKey, }, request: undefined};




      const mutationFn: MutationFunction<Awaited<ReturnType<typeof deleteUpstream>>, DeleteUpstreamMutationVariables> = (props) => {
          const {owner,repo} = props ?? {};

          return  deleteUpstream(owner,repo,requestOptions)
        }






  return  { mutationFn, ...mutationOptions }}

    export type DeleteUpstreamMutationResult = NonNullable<Awaited<ReturnType<typeof deleteUpstream>>>

    export type DeleteUpstreamMutationError = ErrorType<ErrorBody>
    export type DeleteUpstreamMutationVariables = {owner: string;repo: string}

    /**
 * Scope: admin. Branches and tags stay.
 * @summary Stop mirroring
 */
export const useDeleteUpstream = <TError = ErrorType<ErrorBody>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof deleteUpstream>>, TError,DeleteUpstreamMutationVariables, TContext>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient): UseMutationResult<
        Awaited<ReturnType<typeof deleteUpstream>>,
        TError,
        DeleteUpstreamMutationVariables,
        TContext
      > => {
      return useMutation(getDeleteUpstreamMutationOptions(options), queryClient);
    }

export const getGetUpstreamUrl = (owner: string,
    repo: string,) => {




  return `/api/repos/${encodeURIComponent(String(owner))}/${encodeURIComponent(String(repo))}/upstream`
}

/**
 * Scope: read.
 * @summary The GitHub repository this one mirrors, with its last sync
 */
export const getUpstream = async (owner: string,
    repo: string, options?: Parameters<typeof orvalFetch>[1]): Promise<Upstream> => {

  return orvalFetch<Upstream>(getGetUpstreamUrl(owner,repo),
  {
    ...options,
    method: 'GET'


  }
);}





export const getGetUpstreamQueryKey = (owner: string,
    repo: string,) => {
    return [
    `/api/repos/${owner}/${repo}/upstream`
    ] as const;
    }


export const getGetUpstreamQueryOptions = <TData = Awaited<ReturnType<typeof getUpstream>>, TError = ErrorType<ErrorBody>>(owner: string,
    repo: string, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof getUpstream>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
) => {

const {query: queryOptions, request: requestOptions} = options ?? {};

  const queryKey =  queryOptions?.queryKey ?? getGetUpstreamQueryKey(owner,repo);



    const queryFn: QueryFunction<Awaited<ReturnType<typeof getUpstream>>> = ({ signal }) => getUpstream(owner,repo, { signal, ...requestOptions });





   return  { queryKey, queryFn, enabled: owner !== null && owner !== undefined && repo !== null && repo !== undefined, ...queryOptions} as UseQueryOptions<Awaited<ReturnType<typeof getUpstream>>, TError, TData> & { queryKey: DataTag<QueryKey, TData, TError> }
}

export type GetUpstreamQueryResult = NonNullable<Awaited<ReturnType<typeof getUpstream>>>
export type GetUpstreamQueryError = ErrorType<ErrorBody>


/**
 * Scope: read.
 * @summary The GitHub repository this one mirrors, with its last sync
 */
export function useGetUpstream<TData = Awaited<ReturnType<typeof getUpstream>>, TError = ErrorType<ErrorBody>>(
 owner: string,
    repo: string, options: { query:Partial<UseQueryOptions<Awaited<ReturnType<typeof getUpstream>>, TError, TData>> & Pick<
        DefinedInitialDataOptions<
          Awaited<ReturnType<typeof getUpstream>>,
          TError,
          Awaited<ReturnType<typeof getUpstream>>
        > , 'initialData'
      >, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  DefinedUseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: read.
 * @summary The GitHub repository this one mirrors, with its last sync
 */
export function useGetUpstream<TData = Awaited<ReturnType<typeof getUpstream>>, TError = ErrorType<ErrorBody>>(
 owner: string,
    repo: string, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof getUpstream>>, TError, TData>> & Pick<
        UndefinedInitialDataOptions<
          Awaited<ReturnType<typeof getUpstream>>,
          TError,
          Awaited<ReturnType<typeof getUpstream>>
        > , 'initialData'
      >, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: read.
 * @summary The GitHub repository this one mirrors, with its last sync
 */
export function useGetUpstream<TData = Awaited<ReturnType<typeof getUpstream>>, TError = ErrorType<ErrorBody>>(
 owner: string,
    repo: string, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof getUpstream>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: read.
 * @summary The GitHub repository this one mirrors, with its last sync
 */
export function useGetUpstream<TData = Awaited<ReturnType<typeof getUpstream>>, TError = ErrorType<ErrorBody>>(
 owner: string,
    repo: string, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof getUpstream>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
 ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> } {

  const queryOptions = getGetUpstreamQueryOptions(owner,repo,options)

  const query = useQuery(queryOptions, queryClient) as  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> };

  return withQueryKey(query, queryOptions.queryKey);
}







export const getSetUpstreamUrl = (owner: string,
    repo: string,) => {




  return `/api/repos/${encodeURIComponent(String(owner))}/${encodeURIComponent(String(repo))}/upstream`
}

/**
 * Scope: admin. The repository then refuses pushes and merges. Doesn't sync; call syncUpstream for that.
 * @summary Set the public GitHub repository this one mirrors
 */
export const setUpstream = async (owner: string,
    repo: string,
    setUpstreamRequest: SetUpstreamRequest, options?: Parameters<typeof orvalFetch>[1]): Promise<UpstreamWrite> => {

    const getHeaders = (h?: NonNullable<RequestInit['headers']>): Record<string, string | readonly string[]> => {
    if (!h) return {};
    if (h instanceof Headers) return Object.fromEntries(h.entries());
    if (Symbol.iterator in h) {
      return Object.fromEntries(
        Array.from(h as Iterable<Iterable<string>>, (entry) => Array.from(entry) as [string, string]),
      );
    }
    const headers: Record<string, string | readonly string[]> = {};
    for (const [name, value] of Object.entries<string | readonly string[] | undefined>(h)) {
      if (value !== undefined) headers[name] = value;
    }
    return headers;
  };
return orvalFetch<UpstreamWrite>(getSetUpstreamUrl(owner,repo),
  {
    ...options,
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', ...getHeaders(options?.headers) },
    body: JSON.stringify(setUpstreamRequest)
  }
);}





export const getSetUpstreamMutationKey = () => ['setUpstream'] as const;

export const getSetUpstreamMutationOptions = <TError = ErrorType<ErrorBody>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof setUpstream>>, TError,SetUpstreamMutationVariables, TContext>, request?: SecondParameter<typeof orvalFetch>}
): UseMutationOptions<Awaited<ReturnType<typeof setUpstream>>, TError,SetUpstreamMutationVariables, TContext> => {

const mutationKey = getSetUpstreamMutationKey();
const {mutation: mutationOptions, request: requestOptions} = options ?
      options.mutation && 'mutationKey' in options.mutation && options.mutation.mutationKey ?
      options
      : {...options, mutation: {...options.mutation, mutationKey}}
      : {mutation: { mutationKey, }, request: undefined};




      const mutationFn: MutationFunction<Awaited<ReturnType<typeof setUpstream>>, SetUpstreamMutationVariables> = (props) => {
          const {owner,repo,data} = props ?? {};

          return  setUpstream(owner,repo,data,requestOptions)
        }






  return  { mutationFn, ...mutationOptions }}

    export type SetUpstreamMutationResult = NonNullable<Awaited<ReturnType<typeof setUpstream>>>
    export type SetUpstreamMutationBody = SetUpstreamRequest
    export type SetUpstreamMutationError = ErrorType<ErrorBody>
    export type SetUpstreamMutationVariables = {owner: string;repo: string;data: SetUpstreamRequest}

    /**
 * Scope: admin. The repository then refuses pushes and merges. Doesn't sync; call syncUpstream for that.
 * @summary Set the public GitHub repository this one mirrors
 */
export const useSetUpstream = <TError = ErrorType<ErrorBody>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof setUpstream>>, TError,SetUpstreamMutationVariables, TContext>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient): UseMutationResult<
        Awaited<ReturnType<typeof setUpstream>>,
        TError,
        SetUpstreamMutationVariables,
        TContext
      > => {
      return useMutation(getSetUpstreamMutationOptions(options), queryClient);
    }

export const getSyncUpstreamUrl = (owner: string,
    repo: string,) => {




  return `/api/repos/${encodeURIComponent(String(owner))}/${encodeURIComponent(String(repo))}/upstream/sync`
}

/**
 * Scope: write. Moves the refs that changed on GitHub. Other branches, and tags GitHub doesn't have, stay. The first sync is refused when the branch has commits GitHub doesn't.
 * @summary Copy GitHub's default branch and tags
 */
export const syncUpstream = async (owner: string,
    repo: string, options?: Parameters<typeof orvalFetch>[1]): Promise<UpstreamSync> => {

  return orvalFetch<UpstreamSync>(getSyncUpstreamUrl(owner,repo),
  {
    ...options,
    method: 'POST'


  }
);}





export const getSyncUpstreamMutationKey = () => ['syncUpstream'] as const;

export const getSyncUpstreamMutationOptions = <TError = ErrorType<ErrorBody>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof syncUpstream>>, TError,SyncUpstreamMutationVariables, TContext>, request?: SecondParameter<typeof orvalFetch>}
): UseMutationOptions<Awaited<ReturnType<typeof syncUpstream>>, TError,SyncUpstreamMutationVariables, TContext> => {

const mutationKey = getSyncUpstreamMutationKey();
const {mutation: mutationOptions, request: requestOptions} = options ?
      options.mutation && 'mutationKey' in options.mutation && options.mutation.mutationKey ?
      options
      : {...options, mutation: {...options.mutation, mutationKey}}
      : {mutation: { mutationKey, }, request: undefined};




      const mutationFn: MutationFunction<Awaited<ReturnType<typeof syncUpstream>>, SyncUpstreamMutationVariables> = (props) => {
          const {owner,repo} = props ?? {};

          return  syncUpstream(owner,repo,requestOptions)
        }






  return  { mutationFn, ...mutationOptions }}

    export type SyncUpstreamMutationResult = NonNullable<Awaited<ReturnType<typeof syncUpstream>>>

    export type SyncUpstreamMutationError = ErrorType<ErrorBody>
    export type SyncUpstreamMutationVariables = {owner: string;repo: string}

    /**
 * Scope: write. Moves the refs that changed on GitHub. Other branches, and tags GitHub doesn't have, stay. The first sync is refused when the branch has commits GitHub doesn't.
 * @summary Copy GitHub's default branch and tags
 */
export const useSyncUpstream = <TError = ErrorType<ErrorBody>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof syncUpstream>>, TError,SyncUpstreamMutationVariables, TContext>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient): UseMutationResult<
        Awaited<ReturnType<typeof syncUpstream>>,
        TError,
        SyncUpstreamMutationVariables,
        TContext
      > => {
      return useMutation(getSyncUpstreamMutationOptions(options), queryClient);
    }

export const getListVariablesUrl = (owner: string,
    repo: string,) => {




  return `/api/repos/${encodeURIComponent(String(owner))}/${encodeURIComponent(String(repo))}/variables`
}

/**
 * Scope: read.
 * @summary List variables
 */
export const listVariables = async (owner: string,
    repo: string, options?: Parameters<typeof orvalFetch>[1]): Promise<Variable[]> => {

  return orvalFetch<Variable[]>(getListVariablesUrl(owner,repo),
  {
    ...options,
    method: 'GET'


  }
);}





export const getListVariablesQueryKey = (owner: string,
    repo: string,) => {
    return [
    `/api/repos/${owner}/${repo}/variables`
    ] as const;
    }


export const getListVariablesQueryOptions = <TData = Awaited<ReturnType<typeof listVariables>>, TError = ErrorType<ErrorBody>>(owner: string,
    repo: string, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof listVariables>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
) => {

const {query: queryOptions, request: requestOptions} = options ?? {};

  const queryKey =  queryOptions?.queryKey ?? getListVariablesQueryKey(owner,repo);



    const queryFn: QueryFunction<Awaited<ReturnType<typeof listVariables>>> = ({ signal }) => listVariables(owner,repo, { signal, ...requestOptions });





   return  { queryKey, queryFn, enabled: owner !== null && owner !== undefined && repo !== null && repo !== undefined, ...queryOptions} as UseQueryOptions<Awaited<ReturnType<typeof listVariables>>, TError, TData> & { queryKey: DataTag<QueryKey, TData, TError> }
}

export type ListVariablesQueryResult = NonNullable<Awaited<ReturnType<typeof listVariables>>>
export type ListVariablesQueryError = ErrorType<ErrorBody>


/**
 * Scope: read.
 * @summary List variables
 */
export function useListVariables<TData = Awaited<ReturnType<typeof listVariables>>, TError = ErrorType<ErrorBody>>(
 owner: string,
    repo: string, options: { query:Partial<UseQueryOptions<Awaited<ReturnType<typeof listVariables>>, TError, TData>> & Pick<
        DefinedInitialDataOptions<
          Awaited<ReturnType<typeof listVariables>>,
          TError,
          Awaited<ReturnType<typeof listVariables>>
        > , 'initialData'
      >, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  DefinedUseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: read.
 * @summary List variables
 */
export function useListVariables<TData = Awaited<ReturnType<typeof listVariables>>, TError = ErrorType<ErrorBody>>(
 owner: string,
    repo: string, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof listVariables>>, TError, TData>> & Pick<
        UndefinedInitialDataOptions<
          Awaited<ReturnType<typeof listVariables>>,
          TError,
          Awaited<ReturnType<typeof listVariables>>
        > , 'initialData'
      >, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: read.
 * @summary List variables
 */
export function useListVariables<TData = Awaited<ReturnType<typeof listVariables>>, TError = ErrorType<ErrorBody>>(
 owner: string,
    repo: string, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof listVariables>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: read.
 * @summary List variables
 */
export function useListVariables<TData = Awaited<ReturnType<typeof listVariables>>, TError = ErrorType<ErrorBody>>(
 owner: string,
    repo: string, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof listVariables>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
 ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> } {

  const queryOptions = getListVariablesQueryOptions(owner,repo,options)

  const query = useQuery(queryOptions, queryClient) as  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> };

  return withQueryKey(query, queryOptions.queryKey);
}







export const getDeleteVariableUrl = (owner: string,
    repo: string,
    name: string,) => {




  return `/api/repos/${encodeURIComponent(String(owner))}/${encodeURIComponent(String(repo))}/variables/${encodeURIComponent(String(name))}`
}

/**
 * Scope: write.
 * @summary Delete a variable
 */
export const deleteVariable = async (owner: string,
    repo: string,
    name: string, options?: Parameters<typeof orvalFetch>[1]): Promise<DeletedWithEvent> => {

  return orvalFetch<DeletedWithEvent>(getDeleteVariableUrl(owner,repo,name),
  {
    ...options,
    method: 'DELETE'


  }
);}





export const getDeleteVariableMutationKey = () => ['deleteVariable'] as const;

export const getDeleteVariableMutationOptions = <TError = ErrorType<ErrorBody>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof deleteVariable>>, TError,DeleteVariableMutationVariables, TContext>, request?: SecondParameter<typeof orvalFetch>}
): UseMutationOptions<Awaited<ReturnType<typeof deleteVariable>>, TError,DeleteVariableMutationVariables, TContext> => {

const mutationKey = getDeleteVariableMutationKey();
const {mutation: mutationOptions, request: requestOptions} = options ?
      options.mutation && 'mutationKey' in options.mutation && options.mutation.mutationKey ?
      options
      : {...options, mutation: {...options.mutation, mutationKey}}
      : {mutation: { mutationKey, }, request: undefined};




      const mutationFn: MutationFunction<Awaited<ReturnType<typeof deleteVariable>>, DeleteVariableMutationVariables> = (props) => {
          const {owner,repo,name} = props ?? {};

          return  deleteVariable(owner,repo,name,requestOptions)
        }






  return  { mutationFn, ...mutationOptions }}

    export type DeleteVariableMutationResult = NonNullable<Awaited<ReturnType<typeof deleteVariable>>>

    export type DeleteVariableMutationError = ErrorType<ErrorBody>
    export type DeleteVariableMutationVariables = {owner: string;repo: string;name: string}

    /**
 * Scope: write.
 * @summary Delete a variable
 */
export const useDeleteVariable = <TError = ErrorType<ErrorBody>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof deleteVariable>>, TError,DeleteVariableMutationVariables, TContext>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient): UseMutationResult<
        Awaited<ReturnType<typeof deleteVariable>>,
        TError,
        DeleteVariableMutationVariables,
        TContext
      > => {
      return useMutation(getDeleteVariableMutationOptions(options), queryClient);
    }

export const getSetVariableUrl = (owner: string,
    repo: string,
    name: string,) => {




  return `/api/repos/${encodeURIComponent(String(owner))}/${encodeURIComponent(String(repo))}/variables/${encodeURIComponent(String(name))}`
}

/**
 * Scope: write.
 * @summary Set a variable
 */
export const setVariable = async (owner: string,
    repo: string,
    name: string,
    valueRequest: ValueRequest, options?: Parameters<typeof orvalFetch>[1]): Promise<VariableSet> => {

    const getHeaders = (h?: NonNullable<RequestInit['headers']>): Record<string, string | readonly string[]> => {
    if (!h) return {};
    if (h instanceof Headers) return Object.fromEntries(h.entries());
    if (Symbol.iterator in h) {
      return Object.fromEntries(
        Array.from(h as Iterable<Iterable<string>>, (entry) => Array.from(entry) as [string, string]),
      );
    }
    const headers: Record<string, string | readonly string[]> = {};
    for (const [name, value] of Object.entries<string | readonly string[] | undefined>(h)) {
      if (value !== undefined) headers[name] = value;
    }
    return headers;
  };
return orvalFetch<VariableSet>(getSetVariableUrl(owner,repo,name),
  {
    ...options,
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', ...getHeaders(options?.headers) },
    body: JSON.stringify(valueRequest)
  }
);}





export const getSetVariableMutationKey = () => ['setVariable'] as const;

export const getSetVariableMutationOptions = <TError = ErrorType<ErrorBody>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof setVariable>>, TError,SetVariableMutationVariables, TContext>, request?: SecondParameter<typeof orvalFetch>}
): UseMutationOptions<Awaited<ReturnType<typeof setVariable>>, TError,SetVariableMutationVariables, TContext> => {

const mutationKey = getSetVariableMutationKey();
const {mutation: mutationOptions, request: requestOptions} = options ?
      options.mutation && 'mutationKey' in options.mutation && options.mutation.mutationKey ?
      options
      : {...options, mutation: {...options.mutation, mutationKey}}
      : {mutation: { mutationKey, }, request: undefined};




      const mutationFn: MutationFunction<Awaited<ReturnType<typeof setVariable>>, SetVariableMutationVariables> = (props) => {
          const {owner,repo,name,data} = props ?? {};

          return  setVariable(owner,repo,name,data,requestOptions)
        }






  return  { mutationFn, ...mutationOptions }}

    export type SetVariableMutationResult = NonNullable<Awaited<ReturnType<typeof setVariable>>>
    export type SetVariableMutationBody = ValueRequest
    export type SetVariableMutationError = ErrorType<ErrorBody>
    export type SetVariableMutationVariables = {owner: string;repo: string;name: string;data: ValueRequest}

    /**
 * Scope: write.
 * @summary Set a variable
 */
export const useSetVariable = <TError = ErrorType<ErrorBody>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof setVariable>>, TError,SetVariableMutationVariables, TContext>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient): UseMutationResult<
        Awaited<ReturnType<typeof setVariable>>,
        TError,
        SetVariableMutationVariables,
        TContext
      > => {
      return useMutation(getSetVariableMutationOptions(options), queryClient);
    }

export const getListWorkflowsUrl = (owner: string,
    repo: string,
    params?: ListWorkflowsParams,) => {
  const normalizedParams = new URLSearchParams();

  Object.entries(params || {}).forEach(([key, value]) => {

    if (value !== undefined) {
      normalizedParams.append(key, value === null ? 'null' : String(value))
    }
  });

  const stringifiedParams = normalizedParams.toString();

  return stringifiedParams.length > 0 ? `/api/repos/${encodeURIComponent(String(owner))}/${encodeURIComponent(String(repo))}/workflows?${stringifiedParams}` : `/api/repos/${encodeURIComponent(String(owner))}/${encodeURIComponent(String(repo))}/workflows`
}

/**
 * Scope: read.
 * @summary Discover workflows and declared manual inputs at a ref
 */
export const listWorkflows = async (owner: string,
    repo: string,
    params?: ListWorkflowsParams, options?: Parameters<typeof orvalFetch>[1]): Promise<WorkflowWorkspace[]> => {

  return orvalFetch<WorkflowWorkspace[]>(getListWorkflowsUrl(owner,repo,params),
  {
    ...options,
    method: 'GET'


  }
);}





export const getListWorkflowsQueryKey = (owner: string,
    repo: string,
    params?: ListWorkflowsParams,) => {
    return [
    `/api/repos/${owner}/${repo}/workflows`, ...(params ? [params] : [])
    ] as const;
    }


export const getListWorkflowsQueryOptions = <TData = Awaited<ReturnType<typeof listWorkflows>>, TError = ErrorType<ErrorBody>>(owner: string,
    repo: string,
    params?: ListWorkflowsParams, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof listWorkflows>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
) => {

const {query: queryOptions, request: requestOptions} = options ?? {};

  const queryKey =  queryOptions?.queryKey ?? getListWorkflowsQueryKey(owner,repo,params);



    const queryFn: QueryFunction<Awaited<ReturnType<typeof listWorkflows>>> = ({ signal }) => listWorkflows(owner,repo,params, { signal, ...requestOptions });





   return  { queryKey, queryFn, enabled: owner !== null && owner !== undefined && repo !== null && repo !== undefined, ...queryOptions} as UseQueryOptions<Awaited<ReturnType<typeof listWorkflows>>, TError, TData> & { queryKey: DataTag<QueryKey, TData, TError> }
}

export type ListWorkflowsQueryResult = NonNullable<Awaited<ReturnType<typeof listWorkflows>>>
export type ListWorkflowsQueryError = ErrorType<ErrorBody>


/**
 * Scope: read.
 * @summary Discover workflows and declared manual inputs at a ref
 */
export function useListWorkflows<TData = Awaited<ReturnType<typeof listWorkflows>>, TError = ErrorType<ErrorBody>>(
 owner: string,
    repo: string,
    params: undefined |  ListWorkflowsParams, options: { query:Partial<UseQueryOptions<Awaited<ReturnType<typeof listWorkflows>>, TError, TData>> & Pick<
        DefinedInitialDataOptions<
          Awaited<ReturnType<typeof listWorkflows>>,
          TError,
          Awaited<ReturnType<typeof listWorkflows>>
        > , 'initialData'
      >, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  DefinedUseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: read.
 * @summary Discover workflows and declared manual inputs at a ref
 */
export function useListWorkflows<TData = Awaited<ReturnType<typeof listWorkflows>>, TError = ErrorType<ErrorBody>>(
 owner: string,
    repo: string,
    params?: ListWorkflowsParams, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof listWorkflows>>, TError, TData>> & Pick<
        UndefinedInitialDataOptions<
          Awaited<ReturnType<typeof listWorkflows>>,
          TError,
          Awaited<ReturnType<typeof listWorkflows>>
        > , 'initialData'
      >, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: read.
 * @summary Discover workflows and declared manual inputs at a ref
 */
export function useListWorkflows<TData = Awaited<ReturnType<typeof listWorkflows>>, TError = ErrorType<ErrorBody>>(
 owner: string,
    repo: string,
    params?: ListWorkflowsParams, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof listWorkflows>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: read.
 * @summary Discover workflows and declared manual inputs at a ref
 */
export function useListWorkflows<TData = Awaited<ReturnType<typeof listWorkflows>>, TError = ErrorType<ErrorBody>>(
 owner: string,
    repo: string,
    params?: ListWorkflowsParams, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof listWorkflows>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
 ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> } {

  const queryOptions = getListWorkflowsQueryOptions(owner,repo,params,options)

  const query = useQuery(queryOptions, queryClient) as  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> };

  return withQueryKey(query, queryOptions.queryKey);
}







export const getDispatchWorkflowUrl = (owner: string,
    repo: string,) => {




  return `/api/repos/${encodeURIComponent(String(owner))}/${encodeURIComponent(String(repo))}/workflows/dispatch`
}

/**
 * Scope: write. Unknown inputs are refused, and choice and boolean values are checked.
 * @summary Run a workflow with workflow_dispatch
 */
export const dispatchWorkflow = async (owner: string,
    repo: string,
    dispatchRequest: DispatchRequest, options?: Parameters<typeof orvalFetch>[1]): Promise<Run> => {

    const getHeaders = (h?: NonNullable<RequestInit['headers']>): Record<string, string | readonly string[]> => {
    if (!h) return {};
    if (h instanceof Headers) return Object.fromEntries(h.entries());
    if (Symbol.iterator in h) {
      return Object.fromEntries(
        Array.from(h as Iterable<Iterable<string>>, (entry) => Array.from(entry) as [string, string]),
      );
    }
    const headers: Record<string, string | readonly string[]> = {};
    for (const [name, value] of Object.entries<string | readonly string[] | undefined>(h)) {
      if (value !== undefined) headers[name] = value;
    }
    return headers;
  };
return orvalFetch<Run>(getDispatchWorkflowUrl(owner,repo),
  {
    ...options,
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...getHeaders(options?.headers) },
    body: JSON.stringify(dispatchRequest)
  }
);}





export const getDispatchWorkflowMutationKey = () => ['dispatchWorkflow'] as const;

export const getDispatchWorkflowMutationOptions = <TError = ErrorType<ErrorBody>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof dispatchWorkflow>>, TError,DispatchWorkflowMutationVariables, TContext>, request?: SecondParameter<typeof orvalFetch>}
): UseMutationOptions<Awaited<ReturnType<typeof dispatchWorkflow>>, TError,DispatchWorkflowMutationVariables, TContext> => {

const mutationKey = getDispatchWorkflowMutationKey();
const {mutation: mutationOptions, request: requestOptions} = options ?
      options.mutation && 'mutationKey' in options.mutation && options.mutation.mutationKey ?
      options
      : {...options, mutation: {...options.mutation, mutationKey}}
      : {mutation: { mutationKey, }, request: undefined};




      const mutationFn: MutationFunction<Awaited<ReturnType<typeof dispatchWorkflow>>, DispatchWorkflowMutationVariables> = (props) => {
          const {owner,repo,data} = props ?? {};

          return  dispatchWorkflow(owner,repo,data,requestOptions)
        }






  return  { mutationFn, ...mutationOptions }}

    export type DispatchWorkflowMutationResult = NonNullable<Awaited<ReturnType<typeof dispatchWorkflow>>>
    export type DispatchWorkflowMutationBody = DispatchRequest
    export type DispatchWorkflowMutationError = ErrorType<ErrorBody>
    export type DispatchWorkflowMutationVariables = {owner: string;repo: string;data: DispatchRequest}

    /**
 * Scope: write. Unknown inputs are refused, and choice and boolean values are checked.
 * @summary Run a workflow with workflow_dispatch
 */
export const useDispatchWorkflow = <TError = ErrorType<ErrorBody>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof dispatchWorkflow>>, TError,DispatchWorkflowMutationVariables, TContext>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient): UseMutationResult<
        Awaited<ReturnType<typeof dispatchWorkflow>>,
        TError,
        DispatchWorkflowMutationVariables,
        TContext
      > => {
      return useMutation(getDispatchWorkflowMutationOptions(options), queryClient);
    }

export const getListRunnersUrl = () => {




  return `/api/runners`
}

/**
 * Scope: admin, unrestricted. online means seen in the last minute.
 * @summary List runners
 */
export const listRunners = async ( options?: Parameters<typeof orvalFetch>[1]): Promise<RunnerView[]> => {

  return orvalFetch<RunnerView[]>(getListRunnersUrl(),
  {
    ...options,
    method: 'GET'


  }
);}





export const getListRunnersQueryKey = () => {
    return [
    `/api/runners`
    ] as const;
    }


export const getListRunnersQueryOptions = <TData = Awaited<ReturnType<typeof listRunners>>, TError = ErrorType<ErrorBody>>( options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof listRunners>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
) => {

const {query: queryOptions, request: requestOptions} = options ?? {};

  const queryKey =  queryOptions?.queryKey ?? getListRunnersQueryKey();



    const queryFn: QueryFunction<Awaited<ReturnType<typeof listRunners>>> = ({ signal }) => listRunners({ signal, ...requestOptions });





   return  { queryKey, queryFn, ...queryOptions} as UseQueryOptions<Awaited<ReturnType<typeof listRunners>>, TError, TData> & { queryKey: DataTag<QueryKey, TData, TError> }
}

export type ListRunnersQueryResult = NonNullable<Awaited<ReturnType<typeof listRunners>>>
export type ListRunnersQueryError = ErrorType<ErrorBody>


/**
 * Scope: admin, unrestricted. online means seen in the last minute.
 * @summary List runners
 */
export function useListRunners<TData = Awaited<ReturnType<typeof listRunners>>, TError = ErrorType<ErrorBody>>(
  options: { query:Partial<UseQueryOptions<Awaited<ReturnType<typeof listRunners>>, TError, TData>> & Pick<
        DefinedInitialDataOptions<
          Awaited<ReturnType<typeof listRunners>>,
          TError,
          Awaited<ReturnType<typeof listRunners>>
        > , 'initialData'
      >, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  DefinedUseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: admin, unrestricted. online means seen in the last minute.
 * @summary List runners
 */
export function useListRunners<TData = Awaited<ReturnType<typeof listRunners>>, TError = ErrorType<ErrorBody>>(
  options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof listRunners>>, TError, TData>> & Pick<
        UndefinedInitialDataOptions<
          Awaited<ReturnType<typeof listRunners>>,
          TError,
          Awaited<ReturnType<typeof listRunners>>
        > , 'initialData'
      >, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: admin, unrestricted. online means seen in the last minute.
 * @summary List runners
 */
export function useListRunners<TData = Awaited<ReturnType<typeof listRunners>>, TError = ErrorType<ErrorBody>>(
  options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof listRunners>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: admin, unrestricted. online means seen in the last minute.
 * @summary List runners
 */
export function useListRunners<TData = Awaited<ReturnType<typeof listRunners>>, TError = ErrorType<ErrorBody>>(
  options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof listRunners>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
 ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> } {

  const queryOptions = getListRunnersQueryOptions(options)

  const query = useQuery(queryOptions, queryClient) as  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> };

  return withQueryKey(query, queryOptions.queryKey);
}







export const getCreateRunnerUrl = () => {




  return `/api/runners`
}

/**
 * Scope: admin, unrestricted. The token is returned once.
 * @summary Create a runner for a config-file connection
 */
export const createRunner = async (nameRequest: NameRequest, options?: Parameters<typeof orvalFetch>[1]): Promise<RunnerCreated> => {

    const getHeaders = (h?: NonNullable<RequestInit['headers']>): Record<string, string | readonly string[]> => {
    if (!h) return {};
    if (h instanceof Headers) return Object.fromEntries(h.entries());
    if (Symbol.iterator in h) {
      return Object.fromEntries(
        Array.from(h as Iterable<Iterable<string>>, (entry) => Array.from(entry) as [string, string]),
      );
    }
    const headers: Record<string, string | readonly string[]> = {};
    for (const [name, value] of Object.entries<string | readonly string[] | undefined>(h)) {
      if (value !== undefined) headers[name] = value;
    }
    return headers;
  };
return orvalFetch<RunnerCreated>(getCreateRunnerUrl(),
  {
    ...options,
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...getHeaders(options?.headers) },
    body: JSON.stringify(nameRequest)
  }
);}





export const getCreateRunnerMutationKey = () => ['createRunner'] as const;

export const getCreateRunnerMutationOptions = <TError = ErrorType<ErrorBody>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof createRunner>>, TError,CreateRunnerMutationVariables, TContext>, request?: SecondParameter<typeof orvalFetch>}
): UseMutationOptions<Awaited<ReturnType<typeof createRunner>>, TError,CreateRunnerMutationVariables, TContext> => {

const mutationKey = getCreateRunnerMutationKey();
const {mutation: mutationOptions, request: requestOptions} = options ?
      options.mutation && 'mutationKey' in options.mutation && options.mutation.mutationKey ?
      options
      : {...options, mutation: {...options.mutation, mutationKey}}
      : {mutation: { mutationKey, }, request: undefined};




      const mutationFn: MutationFunction<Awaited<ReturnType<typeof createRunner>>, CreateRunnerMutationVariables> = (props) => {
          const {data} = props ?? {};

          return  createRunner(data,requestOptions)
        }






  return  { mutationFn, ...mutationOptions }}

    export type CreateRunnerMutationResult = NonNullable<Awaited<ReturnType<typeof createRunner>>>
    export type CreateRunnerMutationBody = NameRequest
    export type CreateRunnerMutationError = ErrorType<ErrorBody>
    export type CreateRunnerMutationVariables = {data: NameRequest}

    /**
 * Scope: admin, unrestricted. The token is returned once.
 * @summary Create a runner for a config-file connection
 */
export const useCreateRunner = <TError = ErrorType<ErrorBody>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof createRunner>>, TError,CreateRunnerMutationVariables, TContext>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient): UseMutationResult<
        Awaited<ReturnType<typeof createRunner>>,
        TError,
        CreateRunnerMutationVariables,
        TContext
      > => {
      return useMutation(getCreateRunnerMutationOptions(options), queryClient);
    }

export const getListRunnerTokensUrl = () => {




  return `/api/runners/tokens`
}

/**
 * Scope: admin, unrestricted.
 * @summary List registration tokens
 */
export const listRunnerTokens = async ( options?: Parameters<typeof orvalFetch>[1]): Promise<RunnerToken[]> => {

  return orvalFetch<RunnerToken[]>(getListRunnerTokensUrl(),
  {
    ...options,
    method: 'GET'


  }
);}





export const getListRunnerTokensQueryKey = () => {
    return [
    `/api/runners/tokens`
    ] as const;
    }


export const getListRunnerTokensQueryOptions = <TData = Awaited<ReturnType<typeof listRunnerTokens>>, TError = ErrorType<ErrorBody>>( options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof listRunnerTokens>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
) => {

const {query: queryOptions, request: requestOptions} = options ?? {};

  const queryKey =  queryOptions?.queryKey ?? getListRunnerTokensQueryKey();



    const queryFn: QueryFunction<Awaited<ReturnType<typeof listRunnerTokens>>> = ({ signal }) => listRunnerTokens({ signal, ...requestOptions });





   return  { queryKey, queryFn, ...queryOptions} as UseQueryOptions<Awaited<ReturnType<typeof listRunnerTokens>>, TError, TData> & { queryKey: DataTag<QueryKey, TData, TError> }
}

export type ListRunnerTokensQueryResult = NonNullable<Awaited<ReturnType<typeof listRunnerTokens>>>
export type ListRunnerTokensQueryError = ErrorType<ErrorBody>


/**
 * Scope: admin, unrestricted.
 * @summary List registration tokens
 */
export function useListRunnerTokens<TData = Awaited<ReturnType<typeof listRunnerTokens>>, TError = ErrorType<ErrorBody>>(
  options: { query:Partial<UseQueryOptions<Awaited<ReturnType<typeof listRunnerTokens>>, TError, TData>> & Pick<
        DefinedInitialDataOptions<
          Awaited<ReturnType<typeof listRunnerTokens>>,
          TError,
          Awaited<ReturnType<typeof listRunnerTokens>>
        > , 'initialData'
      >, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  DefinedUseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: admin, unrestricted.
 * @summary List registration tokens
 */
export function useListRunnerTokens<TData = Awaited<ReturnType<typeof listRunnerTokens>>, TError = ErrorType<ErrorBody>>(
  options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof listRunnerTokens>>, TError, TData>> & Pick<
        UndefinedInitialDataOptions<
          Awaited<ReturnType<typeof listRunnerTokens>>,
          TError,
          Awaited<ReturnType<typeof listRunnerTokens>>
        > , 'initialData'
      >, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: admin, unrestricted.
 * @summary List registration tokens
 */
export function useListRunnerTokens<TData = Awaited<ReturnType<typeof listRunnerTokens>>, TError = ErrorType<ErrorBody>>(
  options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof listRunnerTokens>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: admin, unrestricted.
 * @summary List registration tokens
 */
export function useListRunnerTokens<TData = Awaited<ReturnType<typeof listRunnerTokens>>, TError = ErrorType<ErrorBody>>(
  options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof listRunnerTokens>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
 ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> } {

  const queryOptions = getListRunnerTokensQueryOptions(options)

  const query = useQuery(queryOptions, queryClient) as  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> };

  return withQueryKey(query, queryOptions.queryKey);
}







export const getCreateRunnerTokenUrl = () => {




  return `/api/runners/tokens`
}

/**
 * Scope: admin, unrestricted. The secret is returned once.
 * @summary Create a registration token for forgejo-runner register
 */
export const createRunnerToken = async (nameRequest: NameRequest, options?: Parameters<typeof orvalFetch>[1]): Promise<RunnerTokenCreated> => {

    const getHeaders = (h?: NonNullable<RequestInit['headers']>): Record<string, string | readonly string[]> => {
    if (!h) return {};
    if (h instanceof Headers) return Object.fromEntries(h.entries());
    if (Symbol.iterator in h) {
      return Object.fromEntries(
        Array.from(h as Iterable<Iterable<string>>, (entry) => Array.from(entry) as [string, string]),
      );
    }
    const headers: Record<string, string | readonly string[]> = {};
    for (const [name, value] of Object.entries<string | readonly string[] | undefined>(h)) {
      if (value !== undefined) headers[name] = value;
    }
    return headers;
  };
return orvalFetch<RunnerTokenCreated>(getCreateRunnerTokenUrl(),
  {
    ...options,
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...getHeaders(options?.headers) },
    body: JSON.stringify(nameRequest)
  }
);}





export const getCreateRunnerTokenMutationKey = () => ['createRunnerToken'] as const;

export const getCreateRunnerTokenMutationOptions = <TError = ErrorType<ErrorBody>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof createRunnerToken>>, TError,CreateRunnerTokenMutationVariables, TContext>, request?: SecondParameter<typeof orvalFetch>}
): UseMutationOptions<Awaited<ReturnType<typeof createRunnerToken>>, TError,CreateRunnerTokenMutationVariables, TContext> => {

const mutationKey = getCreateRunnerTokenMutationKey();
const {mutation: mutationOptions, request: requestOptions} = options ?
      options.mutation && 'mutationKey' in options.mutation && options.mutation.mutationKey ?
      options
      : {...options, mutation: {...options.mutation, mutationKey}}
      : {mutation: { mutationKey, }, request: undefined};




      const mutationFn: MutationFunction<Awaited<ReturnType<typeof createRunnerToken>>, CreateRunnerTokenMutationVariables> = (props) => {
          const {data} = props ?? {};

          return  createRunnerToken(data,requestOptions)
        }






  return  { mutationFn, ...mutationOptions }}

    export type CreateRunnerTokenMutationResult = NonNullable<Awaited<ReturnType<typeof createRunnerToken>>>
    export type CreateRunnerTokenMutationBody = NameRequest
    export type CreateRunnerTokenMutationError = ErrorType<ErrorBody>
    export type CreateRunnerTokenMutationVariables = {data: NameRequest}

    /**
 * Scope: admin, unrestricted. The secret is returned once.
 * @summary Create a registration token for forgejo-runner register
 */
export const useCreateRunnerToken = <TError = ErrorType<ErrorBody>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof createRunnerToken>>, TError,CreateRunnerTokenMutationVariables, TContext>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient): UseMutationResult<
        Awaited<ReturnType<typeof createRunnerToken>>,
        TError,
        CreateRunnerTokenMutationVariables,
        TContext
      > => {
      return useMutation(getCreateRunnerTokenMutationOptions(options), queryClient);
    }

export const getDeleteRunnerTokenUrl = (id: number,) => {




  return `/api/runners/tokens/${encodeURIComponent(String(id))}`
}

/**
 * Scope: admin, unrestricted. Runners it registered are kept.
 * @summary Delete a registration token
 */
export const deleteRunnerToken = async (id: number, options?: Parameters<typeof orvalFetch>[1]): Promise<DeletedIDWithEvent> => {

  return orvalFetch<DeletedIDWithEvent>(getDeleteRunnerTokenUrl(id),
  {
    ...options,
    method: 'DELETE'


  }
);}





export const getDeleteRunnerTokenMutationKey = () => ['deleteRunnerToken'] as const;

export const getDeleteRunnerTokenMutationOptions = <TError = ErrorType<ErrorBody>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof deleteRunnerToken>>, TError,DeleteRunnerTokenMutationVariables, TContext>, request?: SecondParameter<typeof orvalFetch>}
): UseMutationOptions<Awaited<ReturnType<typeof deleteRunnerToken>>, TError,DeleteRunnerTokenMutationVariables, TContext> => {

const mutationKey = getDeleteRunnerTokenMutationKey();
const {mutation: mutationOptions, request: requestOptions} = options ?
      options.mutation && 'mutationKey' in options.mutation && options.mutation.mutationKey ?
      options
      : {...options, mutation: {...options.mutation, mutationKey}}
      : {mutation: { mutationKey, }, request: undefined};




      const mutationFn: MutationFunction<Awaited<ReturnType<typeof deleteRunnerToken>>, DeleteRunnerTokenMutationVariables> = (props) => {
          const {id} = props ?? {};

          return  deleteRunnerToken(id,requestOptions)
        }






  return  { mutationFn, ...mutationOptions }}

    export type DeleteRunnerTokenMutationResult = NonNullable<Awaited<ReturnType<typeof deleteRunnerToken>>>

    export type DeleteRunnerTokenMutationError = ErrorType<ErrorBody>
    export type DeleteRunnerTokenMutationVariables = {id: number}

    /**
 * Scope: admin, unrestricted. Runners it registered are kept.
 * @summary Delete a registration token
 */
export const useDeleteRunnerToken = <TError = ErrorType<ErrorBody>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof deleteRunnerToken>>, TError,DeleteRunnerTokenMutationVariables, TContext>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient): UseMutationResult<
        Awaited<ReturnType<typeof deleteRunnerToken>>,
        TError,
        DeleteRunnerTokenMutationVariables,
        TContext
      > => {
      return useMutation(getDeleteRunnerTokenMutationOptions(options), queryClient);
    }

export const getDeleteRunnerUrl = (id: number,) => {




  return `/api/runners/${encodeURIComponent(String(id))}`
}

/**
 * Scope: admin, unrestricted.
 * @summary Delete a runner
 */
export const deleteRunner = async (id: number, options?: Parameters<typeof orvalFetch>[1]): Promise<DeletedIDWithEvent> => {

  return orvalFetch<DeletedIDWithEvent>(getDeleteRunnerUrl(id),
  {
    ...options,
    method: 'DELETE'


  }
);}





export const getDeleteRunnerMutationKey = () => ['deleteRunner'] as const;

export const getDeleteRunnerMutationOptions = <TError = ErrorType<ErrorBody>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof deleteRunner>>, TError,DeleteRunnerMutationVariables, TContext>, request?: SecondParameter<typeof orvalFetch>}
): UseMutationOptions<Awaited<ReturnType<typeof deleteRunner>>, TError,DeleteRunnerMutationVariables, TContext> => {

const mutationKey = getDeleteRunnerMutationKey();
const {mutation: mutationOptions, request: requestOptions} = options ?
      options.mutation && 'mutationKey' in options.mutation && options.mutation.mutationKey ?
      options
      : {...options, mutation: {...options.mutation, mutationKey}}
      : {mutation: { mutationKey, }, request: undefined};




      const mutationFn: MutationFunction<Awaited<ReturnType<typeof deleteRunner>>, DeleteRunnerMutationVariables> = (props) => {
          const {id} = props ?? {};

          return  deleteRunner(id,requestOptions)
        }






  return  { mutationFn, ...mutationOptions }}

    export type DeleteRunnerMutationResult = NonNullable<Awaited<ReturnType<typeof deleteRunner>>>

    export type DeleteRunnerMutationError = ErrorType<ErrorBody>
    export type DeleteRunnerMutationVariables = {id: number}

    /**
 * Scope: admin, unrestricted.
 * @summary Delete a runner
 */
export const useDeleteRunner = <TError = ErrorType<ErrorBody>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof deleteRunner>>, TError,DeleteRunnerMutationVariables, TContext>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient): UseMutationResult<
        Awaited<ReturnType<typeof deleteRunner>>,
        TError,
        DeleteRunnerMutationVariables,
        TContext
      > => {
      return useMutation(getDeleteRunnerMutationOptions(options), queryClient);
    }

export const getGetSigningKeyUrl = () => {




  return `/api/signing-key`
}

/**
 * Scope: any. Includes an allowed_signers line for git verify-commit.
 * @summary Lyra's own commit signing key
 */
export const getSigningKey = async ( options?: Parameters<typeof orvalFetch>[1]): Promise<SigningKeyView> => {

  return orvalFetch<SigningKeyView>(getGetSigningKeyUrl(),
  {
    ...options,
    method: 'GET'


  }
);}





export const getGetSigningKeyQueryKey = () => {
    return [
    `/api/signing-key`
    ] as const;
    }


export const getGetSigningKeyQueryOptions = <TData = Awaited<ReturnType<typeof getSigningKey>>, TError = ErrorType<ErrorBody>>( options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof getSigningKey>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
) => {

const {query: queryOptions, request: requestOptions} = options ?? {};

  const queryKey =  queryOptions?.queryKey ?? getGetSigningKeyQueryKey();



    const queryFn: QueryFunction<Awaited<ReturnType<typeof getSigningKey>>> = ({ signal }) => getSigningKey({ signal, ...requestOptions });





   return  { queryKey, queryFn, ...queryOptions} as UseQueryOptions<Awaited<ReturnType<typeof getSigningKey>>, TError, TData> & { queryKey: DataTag<QueryKey, TData, TError> }
}

export type GetSigningKeyQueryResult = NonNullable<Awaited<ReturnType<typeof getSigningKey>>>
export type GetSigningKeyQueryError = ErrorType<ErrorBody>


/**
 * Scope: any. Includes an allowed_signers line for git verify-commit.
 * @summary Lyra's own commit signing key
 */
export function useGetSigningKey<TData = Awaited<ReturnType<typeof getSigningKey>>, TError = ErrorType<ErrorBody>>(
  options: { query:Partial<UseQueryOptions<Awaited<ReturnType<typeof getSigningKey>>, TError, TData>> & Pick<
        DefinedInitialDataOptions<
          Awaited<ReturnType<typeof getSigningKey>>,
          TError,
          Awaited<ReturnType<typeof getSigningKey>>
        > , 'initialData'
      >, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  DefinedUseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: any. Includes an allowed_signers line for git verify-commit.
 * @summary Lyra's own commit signing key
 */
export function useGetSigningKey<TData = Awaited<ReturnType<typeof getSigningKey>>, TError = ErrorType<ErrorBody>>(
  options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof getSigningKey>>, TError, TData>> & Pick<
        UndefinedInitialDataOptions<
          Awaited<ReturnType<typeof getSigningKey>>,
          TError,
          Awaited<ReturnType<typeof getSigningKey>>
        > , 'initialData'
      >, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: any. Includes an allowed_signers line for git verify-commit.
 * @summary Lyra's own commit signing key
 */
export function useGetSigningKey<TData = Awaited<ReturnType<typeof getSigningKey>>, TError = ErrorType<ErrorBody>>(
  options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof getSigningKey>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: any. Includes an allowed_signers line for git verify-commit.
 * @summary Lyra's own commit signing key
 */
export function useGetSigningKey<TData = Awaited<ReturnType<typeof getSigningKey>>, TError = ErrorType<ErrorBody>>(
  options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof getSigningKey>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
 ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> } {

  const queryOptions = getGetSigningKeyQueryOptions(options)

  const query = useQuery(queryOptions, queryClient) as  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> };

  return withQueryKey(query, queryOptions.queryKey);
}







export const getListTokensUrl = () => {




  return `/api/tokens`
}

/**
 * Scope: admin, unrestricted.
 * @summary List the caller's tokens
 */
export const listTokens = async ( options?: Parameters<typeof orvalFetch>[1]): Promise<Token[]> => {

  return orvalFetch<Token[]>(getListTokensUrl(),
  {
    ...options,
    method: 'GET'


  }
);}





export const getListTokensQueryKey = () => {
    return [
    `/api/tokens`
    ] as const;
    }


export const getListTokensQueryOptions = <TData = Awaited<ReturnType<typeof listTokens>>, TError = ErrorType<ErrorBody>>( options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof listTokens>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
) => {

const {query: queryOptions, request: requestOptions} = options ?? {};

  const queryKey =  queryOptions?.queryKey ?? getListTokensQueryKey();



    const queryFn: QueryFunction<Awaited<ReturnType<typeof listTokens>>> = ({ signal }) => listTokens({ signal, ...requestOptions });





   return  { queryKey, queryFn, ...queryOptions} as UseQueryOptions<Awaited<ReturnType<typeof listTokens>>, TError, TData> & { queryKey: DataTag<QueryKey, TData, TError> }
}

export type ListTokensQueryResult = NonNullable<Awaited<ReturnType<typeof listTokens>>>
export type ListTokensQueryError = ErrorType<ErrorBody>


/**
 * Scope: admin, unrestricted.
 * @summary List the caller's tokens
 */
export function useListTokens<TData = Awaited<ReturnType<typeof listTokens>>, TError = ErrorType<ErrorBody>>(
  options: { query:Partial<UseQueryOptions<Awaited<ReturnType<typeof listTokens>>, TError, TData>> & Pick<
        DefinedInitialDataOptions<
          Awaited<ReturnType<typeof listTokens>>,
          TError,
          Awaited<ReturnType<typeof listTokens>>
        > , 'initialData'
      >, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  DefinedUseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: admin, unrestricted.
 * @summary List the caller's tokens
 */
export function useListTokens<TData = Awaited<ReturnType<typeof listTokens>>, TError = ErrorType<ErrorBody>>(
  options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof listTokens>>, TError, TData>> & Pick<
        UndefinedInitialDataOptions<
          Awaited<ReturnType<typeof listTokens>>,
          TError,
          Awaited<ReturnType<typeof listTokens>>
        > , 'initialData'
      >, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: admin, unrestricted.
 * @summary List the caller's tokens
 */
export function useListTokens<TData = Awaited<ReturnType<typeof listTokens>>, TError = ErrorType<ErrorBody>>(
  options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof listTokens>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: admin, unrestricted.
 * @summary List the caller's tokens
 */
export function useListTokens<TData = Awaited<ReturnType<typeof listTokens>>, TError = ErrorType<ErrorBody>>(
  options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof listTokens>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
 ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> } {

  const queryOptions = getListTokensQueryOptions(options)

  const query = useQuery(queryOptions, queryClient) as  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> };

  return withQueryKey(query, queryOptions.queryKey);
}







export const getCreateTokenUrl = () => {




  return `/api/tokens`
}

/**
 * Scope: admin, unrestricted. The secret is returned once; only its SHA-256 hash is stored.
 * @summary Create a token
 */
export const createToken = async (createTokenRequest: CreateTokenRequest, options?: Parameters<typeof orvalFetch>[1]): Promise<TokenCreated> => {

    const getHeaders = (h?: NonNullable<RequestInit['headers']>): Record<string, string | readonly string[]> => {
    if (!h) return {};
    if (h instanceof Headers) return Object.fromEntries(h.entries());
    if (Symbol.iterator in h) {
      return Object.fromEntries(
        Array.from(h as Iterable<Iterable<string>>, (entry) => Array.from(entry) as [string, string]),
      );
    }
    const headers: Record<string, string | readonly string[]> = {};
    for (const [name, value] of Object.entries<string | readonly string[] | undefined>(h)) {
      if (value !== undefined) headers[name] = value;
    }
    return headers;
  };
return orvalFetch<TokenCreated>(getCreateTokenUrl(),
  {
    ...options,
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...getHeaders(options?.headers) },
    body: JSON.stringify(createTokenRequest)
  }
);}





export const getCreateTokenMutationKey = () => ['createToken'] as const;

export const getCreateTokenMutationOptions = <TError = ErrorType<ErrorBody>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof createToken>>, TError,CreateTokenMutationVariables, TContext>, request?: SecondParameter<typeof orvalFetch>}
): UseMutationOptions<Awaited<ReturnType<typeof createToken>>, TError,CreateTokenMutationVariables, TContext> => {

const mutationKey = getCreateTokenMutationKey();
const {mutation: mutationOptions, request: requestOptions} = options ?
      options.mutation && 'mutationKey' in options.mutation && options.mutation.mutationKey ?
      options
      : {...options, mutation: {...options.mutation, mutationKey}}
      : {mutation: { mutationKey, }, request: undefined};




      const mutationFn: MutationFunction<Awaited<ReturnType<typeof createToken>>, CreateTokenMutationVariables> = (props) => {
          const {data} = props ?? {};

          return  createToken(data,requestOptions)
        }






  return  { mutationFn, ...mutationOptions }}

    export type CreateTokenMutationResult = NonNullable<Awaited<ReturnType<typeof createToken>>>
    export type CreateTokenMutationBody = CreateTokenRequest
    export type CreateTokenMutationError = ErrorType<ErrorBody>
    export type CreateTokenMutationVariables = {data: CreateTokenRequest}

    /**
 * Scope: admin, unrestricted. The secret is returned once; only its SHA-256 hash is stored.
 * @summary Create a token
 */
export const useCreateToken = <TError = ErrorType<ErrorBody>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof createToken>>, TError,CreateTokenMutationVariables, TContext>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient): UseMutationResult<
        Awaited<ReturnType<typeof createToken>>,
        TError,
        CreateTokenMutationVariables,
        TContext
      > => {
      return useMutation(getCreateTokenMutationOptions(options), queryClient);
    }

export const getRevokeTokenUrl = (id: number,) => {




  return `/api/tokens/${encodeURIComponent(String(id))}`
}

/**
 * Scope: admin, unrestricted.
 * @summary Revoke a token
 */
export const revokeToken = async (id: number, options?: Parameters<typeof orvalFetch>[1]): Promise<RevokedID> => {

  return orvalFetch<RevokedID>(getRevokeTokenUrl(id),
  {
    ...options,
    method: 'DELETE'


  }
);}





export const getRevokeTokenMutationKey = () => ['revokeToken'] as const;

export const getRevokeTokenMutationOptions = <TError = ErrorType<ErrorBody>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof revokeToken>>, TError,RevokeTokenMutationVariables, TContext>, request?: SecondParameter<typeof orvalFetch>}
): UseMutationOptions<Awaited<ReturnType<typeof revokeToken>>, TError,RevokeTokenMutationVariables, TContext> => {

const mutationKey = getRevokeTokenMutationKey();
const {mutation: mutationOptions, request: requestOptions} = options ?
      options.mutation && 'mutationKey' in options.mutation && options.mutation.mutationKey ?
      options
      : {...options, mutation: {...options.mutation, mutationKey}}
      : {mutation: { mutationKey, }, request: undefined};




      const mutationFn: MutationFunction<Awaited<ReturnType<typeof revokeToken>>, RevokeTokenMutationVariables> = (props) => {
          const {id} = props ?? {};

          return  revokeToken(id,requestOptions)
        }






  return  { mutationFn, ...mutationOptions }}

    export type RevokeTokenMutationResult = NonNullable<Awaited<ReturnType<typeof revokeToken>>>

    export type RevokeTokenMutationError = ErrorType<ErrorBody>
    export type RevokeTokenMutationVariables = {id: number}

    /**
 * Scope: admin, unrestricted.
 * @summary Revoke a token
 */
export const useRevokeToken = <TError = ErrorType<ErrorBody>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof revokeToken>>, TError,RevokeTokenMutationVariables, TContext>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient): UseMutationResult<
        Awaited<ReturnType<typeof revokeToken>>,
        TError,
        RevokeTokenMutationVariables,
        TContext
      > => {
      return useMutation(getRevokeTokenMutationOptions(options), queryClient);
    }

export const getGetVersionUrl = () => {




  return `/api/version`
}

/**
 * Scope: any.
 * @summary The server's version, commit and build date
 */
export const getVersion = async ( options?: Parameters<typeof orvalFetch>[1]): Promise<BuildInfo> => {

  return orvalFetch<BuildInfo>(getGetVersionUrl(),
  {
    ...options,
    method: 'GET'


  }
);}





export const getGetVersionQueryKey = () => {
    return [
    `/api/version`
    ] as const;
    }


export const getGetVersionQueryOptions = <TData = Awaited<ReturnType<typeof getVersion>>, TError = ErrorType<ErrorBody>>( options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof getVersion>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
) => {

const {query: queryOptions, request: requestOptions} = options ?? {};

  const queryKey =  queryOptions?.queryKey ?? getGetVersionQueryKey();



    const queryFn: QueryFunction<Awaited<ReturnType<typeof getVersion>>> = ({ signal }) => getVersion({ signal, ...requestOptions });





   return  { queryKey, queryFn, ...queryOptions} as UseQueryOptions<Awaited<ReturnType<typeof getVersion>>, TError, TData> & { queryKey: DataTag<QueryKey, TData, TError> }
}

export type GetVersionQueryResult = NonNullable<Awaited<ReturnType<typeof getVersion>>>
export type GetVersionQueryError = ErrorType<ErrorBody>


/**
 * Scope: any.
 * @summary The server's version, commit and build date
 */
export function useGetVersion<TData = Awaited<ReturnType<typeof getVersion>>, TError = ErrorType<ErrorBody>>(
  options: { query:Partial<UseQueryOptions<Awaited<ReturnType<typeof getVersion>>, TError, TData>> & Pick<
        DefinedInitialDataOptions<
          Awaited<ReturnType<typeof getVersion>>,
          TError,
          Awaited<ReturnType<typeof getVersion>>
        > , 'initialData'
      >, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  DefinedUseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: any.
 * @summary The server's version, commit and build date
 */
export function useGetVersion<TData = Awaited<ReturnType<typeof getVersion>>, TError = ErrorType<ErrorBody>>(
  options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof getVersion>>, TError, TData>> & Pick<
        UndefinedInitialDataOptions<
          Awaited<ReturnType<typeof getVersion>>,
          TError,
          Awaited<ReturnType<typeof getVersion>>
        > , 'initialData'
      >, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: any.
 * @summary The server's version, commit and build date
 */
export function useGetVersion<TData = Awaited<ReturnType<typeof getVersion>>, TError = ErrorType<ErrorBody>>(
  options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof getVersion>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: any.
 * @summary The server's version, commit and build date
 */
export function useGetVersion<TData = Awaited<ReturnType<typeof getVersion>>, TError = ErrorType<ErrorBody>>(
  options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof getVersion>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
 ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> } {

  const queryOptions = getGetVersionQueryOptions(options)

  const query = useQuery(queryOptions, queryClient) as  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> };

  return withQueryKey(query, queryOptions.queryKey);
}







export const getDownloadArchiveUrl = (owner: string,
    repo: string,
    archive: string,) => {




  return `/${encodeURIComponent(String(owner))}/${encodeURIComponent(String(repo))}/archive/${encodeURIComponent(String(archive))}`
}

/**
 * Scope: read. The archive parameter is a branch, tag, or commit followed by .tar.gz or .zip; the ref may contain slashes. Files sit in a <repo>-<ref> directory.
 * @summary Download the files at a ref as a .tar.gz or .zip archive
 */
export const downloadArchive = async (owner: string,
    repo: string,
    archive: string, options?: Parameters<typeof orvalFetch>[1]): Promise<Blob> => {

  return orvalFetch<Blob>(getDownloadArchiveUrl(owner,repo,archive),
  {
    ...options,
    method: 'GET'


  }
);}





export const getDownloadArchiveQueryKey = (owner: string,
    repo: string,
    archive: string,) => {
    return [
    `/${owner}/${repo}/archive/${archive}`
    ] as const;
    }


export const getDownloadArchiveQueryOptions = <TData = Awaited<ReturnType<typeof downloadArchive>>, TError = ErrorType<unknown>>(owner: string,
    repo: string,
    archive: string, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof downloadArchive>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
) => {

const {query: queryOptions, request: requestOptions} = options ?? {};

  const queryKey =  queryOptions?.queryKey ?? getDownloadArchiveQueryKey(owner,repo,archive);



    const queryFn: QueryFunction<Awaited<ReturnType<typeof downloadArchive>>> = ({ signal }) => downloadArchive(owner,repo,archive, { signal, ...requestOptions });





   return  { queryKey, queryFn, enabled: owner !== null && owner !== undefined && repo !== null && repo !== undefined && archive !== null && archive !== undefined, ...queryOptions} as UseQueryOptions<Awaited<ReturnType<typeof downloadArchive>>, TError, TData> & { queryKey: DataTag<QueryKey, TData, TError> }
}

export type DownloadArchiveQueryResult = NonNullable<Awaited<ReturnType<typeof downloadArchive>>>
export type DownloadArchiveQueryError = ErrorType<unknown>


/**
 * Scope: read. The archive parameter is a branch, tag, or commit followed by .tar.gz or .zip; the ref may contain slashes. Files sit in a <repo>-<ref> directory.
 * @summary Download the files at a ref as a .tar.gz or .zip archive
 */
export function useDownloadArchive<TData = Awaited<ReturnType<typeof downloadArchive>>, TError = ErrorType<unknown>>(
 owner: string,
    repo: string,
    archive: string, options: { query:Partial<UseQueryOptions<Awaited<ReturnType<typeof downloadArchive>>, TError, TData>> & Pick<
        DefinedInitialDataOptions<
          Awaited<ReturnType<typeof downloadArchive>>,
          TError,
          Awaited<ReturnType<typeof downloadArchive>>
        > , 'initialData'
      >, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  DefinedUseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: read. The archive parameter is a branch, tag, or commit followed by .tar.gz or .zip; the ref may contain slashes. Files sit in a <repo>-<ref> directory.
 * @summary Download the files at a ref as a .tar.gz or .zip archive
 */
export function useDownloadArchive<TData = Awaited<ReturnType<typeof downloadArchive>>, TError = ErrorType<unknown>>(
 owner: string,
    repo: string,
    archive: string, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof downloadArchive>>, TError, TData>> & Pick<
        UndefinedInitialDataOptions<
          Awaited<ReturnType<typeof downloadArchive>>,
          TError,
          Awaited<ReturnType<typeof downloadArchive>>
        > , 'initialData'
      >, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: read. The archive parameter is a branch, tag, or commit followed by .tar.gz or .zip; the ref may contain slashes. Files sit in a <repo>-<ref> directory.
 * @summary Download the files at a ref as a .tar.gz or .zip archive
 */
export function useDownloadArchive<TData = Awaited<ReturnType<typeof downloadArchive>>, TError = ErrorType<unknown>>(
 owner: string,
    repo: string,
    archive: string, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof downloadArchive>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: read. The archive parameter is a branch, tag, or commit followed by .tar.gz or .zip; the ref may contain slashes. Files sit in a <repo>-<ref> directory.
 * @summary Download the files at a ref as a .tar.gz or .zip archive
 */
export function useDownloadArchive<TData = Awaited<ReturnType<typeof downloadArchive>>, TError = ErrorType<unknown>>(
 owner: string,
    repo: string,
    archive: string, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof downloadArchive>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
 ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> } {

  const queryOptions = getDownloadArchiveQueryOptions(owner,repo,archive,options)

  const query = useQuery(queryOptions, queryClient) as  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> };

  return withQueryKey(query, queryOptions.queryKey);
}







export const getDownloadAttachmentUrl = (owner: string,
    repo: string,
    id: string,
    name: string,) => {




  return `/${encodeURIComponent(String(owner))}/${encodeURIComponent(String(repo))}/attachments/${encodeURIComponent(String(id))}/${encodeURIComponent(String(name))}`
}

/**
 * Scope: read. Supports range requests.
 * @summary Download an attachment
 */
export const downloadAttachment = async (owner: string,
    repo: string,
    id: string,
    name: string, options?: Parameters<typeof orvalFetch>[1]): Promise<Blob> => {

  return orvalFetch<Blob>(getDownloadAttachmentUrl(owner,repo,id,name),
  {
    ...options,
    method: 'GET'


  }
);}





export const getDownloadAttachmentQueryKey = (owner: string,
    repo: string,
    id: string,
    name: string,) => {
    return [
    `/${owner}/${repo}/attachments/${id}/${name}`
    ] as const;
    }


export const getDownloadAttachmentQueryOptions = <TData = Awaited<ReturnType<typeof downloadAttachment>>, TError = ErrorType<ErrorBody>>(owner: string,
    repo: string,
    id: string,
    name: string, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof downloadAttachment>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
) => {

const {query: queryOptions, request: requestOptions} = options ?? {};

  const queryKey =  queryOptions?.queryKey ?? getDownloadAttachmentQueryKey(owner,repo,id,name);



    const queryFn: QueryFunction<Awaited<ReturnType<typeof downloadAttachment>>> = ({ signal }) => downloadAttachment(owner,repo,id,name, { signal, ...requestOptions });





   return  { queryKey, queryFn, enabled: owner !== null && owner !== undefined && repo !== null && repo !== undefined && id !== null && id !== undefined && name !== null && name !== undefined, ...queryOptions} as UseQueryOptions<Awaited<ReturnType<typeof downloadAttachment>>, TError, TData> & { queryKey: DataTag<QueryKey, TData, TError> }
}

export type DownloadAttachmentQueryResult = NonNullable<Awaited<ReturnType<typeof downloadAttachment>>>
export type DownloadAttachmentQueryError = ErrorType<ErrorBody>


/**
 * Scope: read. Supports range requests.
 * @summary Download an attachment
 */
export function useDownloadAttachment<TData = Awaited<ReturnType<typeof downloadAttachment>>, TError = ErrorType<ErrorBody>>(
 owner: string,
    repo: string,
    id: string,
    name: string, options: { query:Partial<UseQueryOptions<Awaited<ReturnType<typeof downloadAttachment>>, TError, TData>> & Pick<
        DefinedInitialDataOptions<
          Awaited<ReturnType<typeof downloadAttachment>>,
          TError,
          Awaited<ReturnType<typeof downloadAttachment>>
        > , 'initialData'
      >, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  DefinedUseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: read. Supports range requests.
 * @summary Download an attachment
 */
export function useDownloadAttachment<TData = Awaited<ReturnType<typeof downloadAttachment>>, TError = ErrorType<ErrorBody>>(
 owner: string,
    repo: string,
    id: string,
    name: string, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof downloadAttachment>>, TError, TData>> & Pick<
        UndefinedInitialDataOptions<
          Awaited<ReturnType<typeof downloadAttachment>>,
          TError,
          Awaited<ReturnType<typeof downloadAttachment>>
        > , 'initialData'
      >, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: read. Supports range requests.
 * @summary Download an attachment
 */
export function useDownloadAttachment<TData = Awaited<ReturnType<typeof downloadAttachment>>, TError = ErrorType<ErrorBody>>(
 owner: string,
    repo: string,
    id: string,
    name: string, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof downloadAttachment>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: read. Supports range requests.
 * @summary Download an attachment
 */
export function useDownloadAttachment<TData = Awaited<ReturnType<typeof downloadAttachment>>, TError = ErrorType<ErrorBody>>(
 owner: string,
    repo: string,
    id: string,
    name: string, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof downloadAttachment>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
 ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> } {

  const queryOptions = getDownloadAttachmentQueryOptions(owner,repo,id,name,options)

  const query = useQuery(queryOptions, queryClient) as  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> };

  return withQueryKey(query, queryOptions.queryKey);
}







export const getDownloadAssetByTagUrl = (owner: string,
    repo: string,
    tag: string,
    name: string,) => {




  return `/${encodeURIComponent(String(owner))}/${encodeURIComponent(String(repo))}/releases/download/${encodeURIComponent(String(tag))}/${encodeURIComponent(String(name))}`
}

/**
 * Scope: read. A stable URL with range support; the tag may contain slashes.
 * @summary Download an asset by tag
 */
export const downloadAssetByTag = async (owner: string,
    repo: string,
    tag: string,
    name: string, options?: Parameters<typeof orvalFetch>[1]): Promise<Blob> => {

  return orvalFetch<Blob>(getDownloadAssetByTagUrl(owner,repo,tag,name),
  {
      responseType: 'blob',
    ...options,
    method: 'GET'


  }
);}





export const getDownloadAssetByTagQueryKey = (owner: string,
    repo: string,
    tag: string,
    name: string,) => {
    return [
    `/${owner}/${repo}/releases/download/${tag}/${name}`
    ] as const;
    }


export const getDownloadAssetByTagQueryOptions = <TData = Awaited<ReturnType<typeof downloadAssetByTag>>, TError = ErrorType<ErrorBody>>(owner: string,
    repo: string,
    tag: string,
    name: string, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof downloadAssetByTag>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
) => {

const {query: queryOptions, request: requestOptions} = options ?? {};

  const queryKey =  queryOptions?.queryKey ?? getDownloadAssetByTagQueryKey(owner,repo,tag,name);



    const queryFn: QueryFunction<Awaited<ReturnType<typeof downloadAssetByTag>>> = ({ signal }) => downloadAssetByTag(owner,repo,tag,name, { signal, ...requestOptions });





   return  { queryKey, queryFn, enabled: owner !== null && owner !== undefined && repo !== null && repo !== undefined && tag !== null && tag !== undefined && name !== null && name !== undefined, ...queryOptions} as UseQueryOptions<Awaited<ReturnType<typeof downloadAssetByTag>>, TError, TData> & { queryKey: DataTag<QueryKey, TData, TError> }
}

export type DownloadAssetByTagQueryResult = NonNullable<Awaited<ReturnType<typeof downloadAssetByTag>>>
export type DownloadAssetByTagQueryError = ErrorType<ErrorBody>


/**
 * Scope: read. A stable URL with range support; the tag may contain slashes.
 * @summary Download an asset by tag
 */
export function useDownloadAssetByTag<TData = Awaited<ReturnType<typeof downloadAssetByTag>>, TError = ErrorType<ErrorBody>>(
 owner: string,
    repo: string,
    tag: string,
    name: string, options: { query:Partial<UseQueryOptions<Awaited<ReturnType<typeof downloadAssetByTag>>, TError, TData>> & Pick<
        DefinedInitialDataOptions<
          Awaited<ReturnType<typeof downloadAssetByTag>>,
          TError,
          Awaited<ReturnType<typeof downloadAssetByTag>>
        > , 'initialData'
      >, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  DefinedUseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: read. A stable URL with range support; the tag may contain slashes.
 * @summary Download an asset by tag
 */
export function useDownloadAssetByTag<TData = Awaited<ReturnType<typeof downloadAssetByTag>>, TError = ErrorType<ErrorBody>>(
 owner: string,
    repo: string,
    tag: string,
    name: string, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof downloadAssetByTag>>, TError, TData>> & Pick<
        UndefinedInitialDataOptions<
          Awaited<ReturnType<typeof downloadAssetByTag>>,
          TError,
          Awaited<ReturnType<typeof downloadAssetByTag>>
        > , 'initialData'
      >, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: read. A stable URL with range support; the tag may contain slashes.
 * @summary Download an asset by tag
 */
export function useDownloadAssetByTag<TData = Awaited<ReturnType<typeof downloadAssetByTag>>, TError = ErrorType<ErrorBody>>(
 owner: string,
    repo: string,
    tag: string,
    name: string, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof downloadAssetByTag>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: read. A stable URL with range support; the tag may contain slashes.
 * @summary Download an asset by tag
 */
export function useDownloadAssetByTag<TData = Awaited<ReturnType<typeof downloadAssetByTag>>, TError = ErrorType<ErrorBody>>(
 owner: string,
    repo: string,
    tag: string,
    name: string, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof downloadAssetByTag>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
 ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> } {

  const queryOptions = getDownloadAssetByTagQueryOptions(owner,repo,tag,name,options)

  const query = useQuery(queryOptions, queryClient) as  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> };

  return withQueryKey(query, queryOptions.queryKey);
}







export const getDownloadLatestAssetUrl = (owner: string,
    repo: string,
    name: string,) => {




  return `/${encodeURIComponent(String(owner))}/${encodeURIComponent(String(repo))}/releases/latest/download/${encodeURIComponent(String(name))}`
}

/**
 * Scope: read.
 * @summary Download an asset of the latest release
 */
export const downloadLatestAsset = async (owner: string,
    repo: string,
    name: string, options?: Parameters<typeof orvalFetch>[1]): Promise<Blob> => {

  return orvalFetch<Blob>(getDownloadLatestAssetUrl(owner,repo,name),
  {
      responseType: 'blob',
    ...options,
    method: 'GET'


  }
);}





export const getDownloadLatestAssetQueryKey = (owner: string,
    repo: string,
    name: string,) => {
    return [
    `/${owner}/${repo}/releases/latest/download/${name}`
    ] as const;
    }


export const getDownloadLatestAssetQueryOptions = <TData = Awaited<ReturnType<typeof downloadLatestAsset>>, TError = ErrorType<ErrorBody>>(owner: string,
    repo: string,
    name: string, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof downloadLatestAsset>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
) => {

const {query: queryOptions, request: requestOptions} = options ?? {};

  const queryKey =  queryOptions?.queryKey ?? getDownloadLatestAssetQueryKey(owner,repo,name);



    const queryFn: QueryFunction<Awaited<ReturnType<typeof downloadLatestAsset>>> = ({ signal }) => downloadLatestAsset(owner,repo,name, { signal, ...requestOptions });





   return  { queryKey, queryFn, enabled: owner !== null && owner !== undefined && repo !== null && repo !== undefined && name !== null && name !== undefined, ...queryOptions} as UseQueryOptions<Awaited<ReturnType<typeof downloadLatestAsset>>, TError, TData> & { queryKey: DataTag<QueryKey, TData, TError> }
}

export type DownloadLatestAssetQueryResult = NonNullable<Awaited<ReturnType<typeof downloadLatestAsset>>>
export type DownloadLatestAssetQueryError = ErrorType<ErrorBody>


/**
 * Scope: read.
 * @summary Download an asset of the latest release
 */
export function useDownloadLatestAsset<TData = Awaited<ReturnType<typeof downloadLatestAsset>>, TError = ErrorType<ErrorBody>>(
 owner: string,
    repo: string,
    name: string, options: { query:Partial<UseQueryOptions<Awaited<ReturnType<typeof downloadLatestAsset>>, TError, TData>> & Pick<
        DefinedInitialDataOptions<
          Awaited<ReturnType<typeof downloadLatestAsset>>,
          TError,
          Awaited<ReturnType<typeof downloadLatestAsset>>
        > , 'initialData'
      >, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  DefinedUseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: read.
 * @summary Download an asset of the latest release
 */
export function useDownloadLatestAsset<TData = Awaited<ReturnType<typeof downloadLatestAsset>>, TError = ErrorType<ErrorBody>>(
 owner: string,
    repo: string,
    name: string, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof downloadLatestAsset>>, TError, TData>> & Pick<
        UndefinedInitialDataOptions<
          Awaited<ReturnType<typeof downloadLatestAsset>>,
          TError,
          Awaited<ReturnType<typeof downloadLatestAsset>>
        > , 'initialData'
      >, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: read.
 * @summary Download an asset of the latest release
 */
export function useDownloadLatestAsset<TData = Awaited<ReturnType<typeof downloadLatestAsset>>, TError = ErrorType<ErrorBody>>(
 owner: string,
    repo: string,
    name: string, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof downloadLatestAsset>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
/**
 * Scope: read.
 * @summary Download an asset of the latest release
 */
export function useDownloadLatestAsset<TData = Awaited<ReturnType<typeof downloadLatestAsset>>, TError = ErrorType<ErrorBody>>(
 owner: string,
    repo: string,
    name: string, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof downloadLatestAsset>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
 ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> } {

  const queryOptions = getDownloadLatestAssetQueryOptions(owner,repo,name,options)

  const query = useQuery(queryOptions, queryClient) as  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> };

  return withQueryKey(query, queryOptions.queryKey);
}







