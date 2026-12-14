import { useRef, useState } from 'react';
import type { CommentActivitySummary, OtherActivityRecordSummary, PostRecordSummary, ReactionRecordSummary } from '../../../shared/archive/inspection';
import { createRequestGate } from '../../../shared/request-gate';

export function useArchiveActivity(onError: (message: string) => void) {
  const [postRecords, setPostRecords] = useState<PostRecordSummary[]>([]);
  const [postPage, setPostPage] = useState(1);
  const [postTotal, setPostTotal] = useState(0);
  const [postAppliedFilter, setPostAppliedFilter] = useState('');
  const [isLoadingPosts, setIsLoadingPosts] = useState(false);
  const [postFilter, setPostFilter] = useState('');
  const [postDateFrom, setPostDateFrom] = useState('');
  const [postDateTo, setPostDateTo] = useState('');

  const [commentRecords, setCommentRecords] = useState<CommentActivitySummary[]>([]);
  const [commentPage, setCommentPage] = useState(1);
  const [commentTotal, setCommentTotal] = useState(0);
  const [commentAppliedFilter, setCommentAppliedFilter] = useState('');
  const [isLoadingComments, setIsLoadingComments] = useState(false);
  const [commentFilter, setCommentFilter] = useState('');
  const [commentDateFrom, setCommentDateFrom] = useState('');
  const [commentDateTo, setCommentDateTo] = useState('');

  const [reactionRecords, setReactionRecords] = useState<ReactionRecordSummary[]>([]);
  const [reactionPage, setReactionPage] = useState(1);
  const [reactionTotal, setReactionTotal] = useState(0);
  const [reactionAppliedFilter, setReactionAppliedFilter] = useState('');
  const [isLoadingReactions, setIsLoadingReactions] = useState(false);
  const [reactionFilter, setReactionFilter] = useState('');
  const [reactionDateFrom, setReactionDateFrom] = useState('');
  const [reactionDateTo, setReactionDateTo] = useState('');

  const [otherActivityRecords, setOtherActivityRecords] = useState<OtherActivityRecordSummary[]>([]);
  const [otherActivityPage, setOtherActivityPage] = useState(1);
  const [otherActivityTotal, setOtherActivityTotal] = useState(0);
  const [otherActivityAppliedFilter, setOtherActivityAppliedFilter] = useState('');
  const [otherActivityFilter, setOtherActivityFilter] = useState('');
  const [isLoadingOtherActivity, setIsLoadingOtherActivity] = useState(false);

  const postsRequestGate = useRef(createRequestGate());
  const commentsRequestGate = useRef(createRequestGate());
  const reactionsRequestGate = useRef(createRequestGate());
  const otherActivityRequestGate = useRef(createRequestGate());

  async function loadPostActivity(page = 1, query = postAppliedFilter, dateFrom = postDateFrom, dateTo = postDateTo) {
    const requestId = postsRequestGate.current.begin();
    setIsLoadingPosts(true);
    try {
      const result = await window.desktopApi.listPostsForSelectedBackup(page, query, dateFrom || null, dateTo || null);
      if (!postsRequestGate.current.isCurrent(requestId)) return;
      setPostRecords(result.items);
      setPostPage(result.page);
      setPostTotal(result.total);
      setPostAppliedFilter(query);
    } catch {
      if (postsRequestGate.current.isCurrent(requestId)) onError('Posts could not be loaded from the selected backup.');
    } finally {
      if (postsRequestGate.current.isCurrent(requestId)) setIsLoadingPosts(false);
    }
  }

  function applyPostFilter() { void loadPostActivity(1, postFilter.trim()); }

  async function loadCommentActivity(page = 1, query = commentAppliedFilter, dateFrom = commentDateFrom, dateTo = commentDateTo) {
    const requestId = commentsRequestGate.current.begin();
    setIsLoadingComments(true);
    try {
      const result = await window.desktopApi.listCommentsForSelectedBackup(page, query, dateFrom || null, dateTo || null);
      if (!commentsRequestGate.current.isCurrent(requestId)) return;
      setCommentRecords(result.items);
      setCommentPage(result.page);
      setCommentTotal(result.total);
      setCommentAppliedFilter(query);
    } catch {
      if (commentsRequestGate.current.isCurrent(requestId)) onError('Comments could not be loaded from the selected backup.');
    } finally {
      if (commentsRequestGate.current.isCurrent(requestId)) setIsLoadingComments(false);
    }
  }

  function applyCommentFilter() { void loadCommentActivity(1, commentFilter.trim()); }

  async function loadReactionActivity(page = 1, query = reactionAppliedFilter, dateFrom = reactionDateFrom, dateTo = reactionDateTo) {
    const requestId = reactionsRequestGate.current.begin();
    setIsLoadingReactions(true);
    try {
      const result = await window.desktopApi.listReactionsForSelectedBackup(page, query, dateFrom || null, dateTo || null);
      if (!reactionsRequestGate.current.isCurrent(requestId)) return;
      setReactionRecords(result.items);
      setReactionPage(result.page);
      setReactionTotal(result.total);
      setReactionAppliedFilter(query);
    } catch {
      if (reactionsRequestGate.current.isCurrent(requestId)) onError('Likes & Reactions could not be loaded from the selected backup.');
    } finally {
      if (reactionsRequestGate.current.isCurrent(requestId)) setIsLoadingReactions(false);
    }
  }

  function applyReactionFilter() { void loadReactionActivity(1, reactionFilter.trim()); }

  async function loadOtherActivity(page = 1, query = otherActivityAppliedFilter) {
    const requestId = otherActivityRequestGate.current.begin();
    setIsLoadingOtherActivity(true);
    try {
      const result = await window.desktopApi.listOtherActivityForSelectedBackup(page, query);
      if (!otherActivityRequestGate.current.isCurrent(requestId)) return;
      setOtherActivityRecords(result.items);
      setOtherActivityPage(result.page);
      setOtherActivityTotal(result.total);
      setOtherActivityAppliedFilter(query);
    } catch {
      if (otherActivityRequestGate.current.isCurrent(requestId)) onError('Other Activity records could not be loaded from the selected backup.');
    } finally {
      if (otherActivityRequestGate.current.isCurrent(requestId)) setIsLoadingOtherActivity(false);
    }
  }

  function applyOtherActivityFilter() { void loadOtherActivity(1, otherActivityFilter.trim()); }

  function resetActivity() {
    postsRequestGate.current.invalidate();
    commentsRequestGate.current.invalidate();
    reactionsRequestGate.current.invalidate();
    otherActivityRequestGate.current.invalidate();

    setPostRecords([]);
    setPostPage(1);
    setPostTotal(0);
    setPostAppliedFilter('');
    setIsLoadingPosts(false);
    setPostFilter('');
    setPostDateFrom('');
    setPostDateTo('');

    setCommentRecords([]);
    setCommentPage(1);
    setCommentTotal(0);
    setCommentAppliedFilter('');
    setIsLoadingComments(false);
    setCommentFilter('');
    setCommentDateFrom('');
    setCommentDateTo('');

    setReactionRecords([]);
    setReactionPage(1);
    setReactionTotal(0);
    setReactionAppliedFilter('');
    setIsLoadingReactions(false);
    setReactionFilter('');
    setReactionDateFrom('');
    setReactionDateTo('');

    setOtherActivityRecords([]);
    setOtherActivityPage(1);
    setOtherActivityTotal(0);
    setOtherActivityAppliedFilter('');
    setOtherActivityFilter('');
    setIsLoadingOtherActivity(false);
  }

  return {
    applyCommentFilter,
    applyOtherActivityFilter,
    applyPostFilter,
    applyReactionFilter,
    commentAppliedFilter,
    commentDateFrom,
    commentDateTo,
    commentFilter,
    commentPage,
    commentRecords,
    commentTotal,
    isLoadingComments,
    isLoadingOtherActivity,
    isLoadingPosts,
    isLoadingReactions,
    loadCommentActivity,
    loadOtherActivity,
    loadPostActivity,
    loadReactionActivity,
    otherActivityAppliedFilter,
    otherActivityFilter,
    otherActivityPage,
    otherActivityRecords,
    otherActivityTotal,
    postAppliedFilter,
    postDateFrom,
    postDateTo,
    postFilter,
    postPage,
    postRecords,
    postTotal,
    reactionAppliedFilter,
    reactionDateFrom,
    reactionDateTo,
    reactionFilter,
    reactionPage,
    reactionRecords,
    reactionTotal,
    resetActivity,
    setCommentAppliedFilter,
    setCommentDateFrom,
    setCommentDateTo,
    setCommentFilter,
    setCommentPage,
    setCommentRecords,
    setCommentTotal,
    setIsLoadingComments,
    setIsLoadingOtherActivity,
    setIsLoadingPosts,
    setIsLoadingReactions,
    setOtherActivityAppliedFilter,
    setOtherActivityFilter,
    setOtherActivityPage,
    setOtherActivityRecords,
    setOtherActivityTotal,
    setPostAppliedFilter,
    setPostDateFrom,
    setPostDateTo,
    setPostFilter,
    setPostPage,
    setPostRecords,
    setPostTotal,
    setReactionAppliedFilter,
    setReactionDateFrom,
    setReactionDateTo,
    setReactionFilter,
    setReactionPage,
    setReactionRecords,
    setReactionTotal
  };
}
