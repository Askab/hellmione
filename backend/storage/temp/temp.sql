select
    groups.*,
    (
        select
            count(*)
        from
            `messages`
        where
            `groups`.`id` = `messages`.`group_id`
            and `messages`.`user_id` != 1
            and messages.created_at > (
                SELECT
                    IFNULL (
                        groups_users_connections.last_read_at,
                        '1970-01-01 00:00:00'
                    ) AS last_read_at
                FROM
                    groups_users_connections
                WHERE
                    groups_users_connections.group_id = messages.group_id
                    AND groups_users_connections.user_id = 1
            )
    ) as `unread_count`,
    (
        select
            count(*)
        from
            `messages`
        where
            `groups`.`id` = `messages`.`group_id`
            and `messages`.`user_id` != 1
            and exists (
                select
                    *
                from
                    `message_mentions`
                where
                    `messages`.`id` = `message_mentions`.`message_id`
                    and `message_mentions`.`mentioned_user_id` = 1
            )
            and messages.created_at > (
                SELECT
                    IFNULL (
                        groups_users_connections.last_read_at,
                        '1970-01-01 00:00:00'
                    ) AS last_read_at
                FROM
                    groups_users_connections
                WHERE
                    groups_users_connections.group_id = messages.group_id
                    AND groups_users_connections.user_id = 1
            )
    ) as `unread_mentions_count`,
    (
        select
            count(*)
        from
            `users`
            inner join `groups_users_connections` on `users`.`id` = `groups_users_connections`.`user_id`
        where
            `groups`.`id` = `groups_users_connections`.`group_id`
    ) as `members_count`,
    (
        select
            max(`messages`.`created_at`)
        from
            `messages`
        where
            `groups`.`id` = `messages`.`group_id`
    ) as `messages_max_created_at`,
    groups_users_connections.pinned_at as pinned_at,
    groups_users_connections.last_read_at as last_read_at,
    groups_users_connections.last_deleted_at as last_deleted_at
from
    `groups`
    inner join `groups_users_connections` on `groups_users_connections`.`group_id` = `groups`.`id`
where
    exists (
        select
            *
        from
            `users`
            inner join `groups_users_connections` on `users`.`id` = `groups_users_connections`.`user_id`
        where
            `groups`.`id` = `groups_users_connections`.`group_id`
            and `groups_users_connections`.`user_id` = 1
    )
    and `groups_users_connections`.`user_id` = 1
order by
    `groups_users_connections`.`pinned_at` desc,
    `messages_max_created_at` desc